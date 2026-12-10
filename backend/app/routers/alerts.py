from datetime import UTC, datetime

import httpx
from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, Field

from app.services.push import send_fcm_push
from app.services.quakes import QuakeEvent, fetch_usgs_feed, filter_quakes
from app.services.store import (
    add_alert_history,
    delete_subscription,
    get_alert_history,
    get_subscription,
    update_subscription_prefs,
    upsert_subscription,
)

router = APIRouter(prefix="/api", tags=["alerts"])


class AlertPrefs(BaseModel):
    rain: bool = True
    storm: bool = True
    cloudy: bool = False
    heatwave: bool = True
    extreme_heat: bool = True
    unhealthy_air: bool = True
    earthquake: bool = True
    rain_threshold_pct: int = Field(default=60, ge=10, le=100)
    aqi_threshold: int = Field(default=151, ge=50, le=300)
    quake_radius_km: int = Field(default=500, ge=50, le=2000)


class SubscribeRequest(BaseModel):
    fcm_token: str = Field(..., min_length=10)
    lat: float = Field(..., ge=-90, le=90)
    lon: float = Field(..., ge=-180, le=180)
    location_name: str = Field(default="Saved location", max_length=120)
    prefs: AlertPrefs = Field(default_factory=AlertPrefs)


class UpdatePrefsRequest(BaseModel):
    token_id: str = Field(..., min_length=8)
    lat: float | None = Field(default=None, ge=-90, le=90)
    lon: float | None = Field(default=None, ge=-180, le=180)
    location_name: str | None = Field(default=None, max_length=120)
    prefs: AlertPrefs | None = None


class TestAlertRequest(BaseModel):
    token_id: str | None = None
    fcm_token: str | None = None
    location_name: str = Field(default="Test Location", max_length=120)


@router.post("/alerts/subscribe")
async def subscribe(req: SubscribeRequest) -> dict[str, str]:
    """Save FCM push subscription and preferences in Firestore."""
    token_id = upsert_subscription(
        fcm_token=req.fcm_token,
        lat=req.lat,
        lon=req.lon,
        location_name=req.location_name,
        prefs=req.prefs.model_dump(),
    )
    return {"token_id": token_id, "status": "subscribed"}


@router.put("/alerts/prefs")
async def update_prefs(req: UpdatePrefsRequest) -> dict[str, str]:
    """Update saved alert location or preferences."""
    updated = update_subscription_prefs(
        token_id=req.token_id,
        lat=req.lat,
        lon=req.lon,
        location_name=req.location_name,
        prefs=req.prefs.model_dump() if req.prefs is not None else None,
    )
    if not updated:
        raise HTTPException(status_code=404, detail="Subscription not found")
    return {"status": "updated"}


@router.delete("/alerts/subscription")
async def remove_subscription(token_id: str = Query(..., min_length=8)) -> dict[str, bool]:
    """Delete a user's subscription, cooldowns, and alert history."""
    deleted = delete_subscription(token_id)
    return {"deleted": deleted}


@router.get("/alerts/history")
async def history(token_id: str = Query(..., min_length=8)) -> list[dict]:
    """Return last 50 alert notifications for a subscriber."""
    try:
        return get_alert_history(token_id, limit=50)
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail="Could not load alert history (Firestore index or connection error).",
        ) from exc


@router.post("/alerts/test")
async def send_test_alert(req: TestAlertRequest) -> dict[str, str]:
    """Send a test push notification via FCM."""
    fcm_token = req.fcm_token
    token_id = req.token_id
    loc_name = req.location_name

    if token_id and not fcm_token:
        sub = get_subscription(token_id)
        if not sub:
            raise HTTPException(status_code=404, detail="Subscription not found")
        fcm_token = sub.get("fcm_token")
        loc_name = sub.get("location_name") or loc_name

    if not fcm_token:
        raise HTTPException(status_code=400, detail="Provide token_id or fcm_token")

    res = send_fcm_push(
        fcm_token=fcm_token,
        title="UrbanCool AI Test Alert",
        body=f"Push notifications are active for {loc_name}.",
        alert_type="test",
    )
    if not res.ok:
        if res.invalid_token and token_id:
            delete_subscription(token_id)
        raise HTTPException(status_code=502, detail=res.error or "Push delivery failed")

    if token_id:
        add_alert_history(
            token_id=token_id,
            alert_type="test",
            title="UrbanCool AI Test Alert",
            body=f"Push notifications are active for {loc_name}.",
            location_name=loc_name,
            sent_at=datetime.now(UTC),
        )
    return {"status": "sent"}


@router.get("/quakes", response_model=list[QuakeEvent])
async def quakes(
    lat: float = Query(..., ge=-90, le=90),
    lon: float = Query(..., ge=-180, le=180),
    radius_km: float = Query(default=500.0, ge=50, le=2000),
) -> list[QuakeEvent]:
    """Return recent USGS earthquakes (M >= 4.5) near coordinates."""
    try:
        feed = await fetch_usgs_feed("day")
    except (httpx.HTTPError, ValueError) as exc:
        raise HTTPException(
            status_code=502, detail="USGS earthquake feed is temporarily unavailable."
        ) from exc
    return filter_quakes(feed, lat=lat, lon=lon, radius_km=radius_km, min_magnitude=4.5)

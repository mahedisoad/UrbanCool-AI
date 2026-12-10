import hmac
from datetime import UTC, datetime

import httpx
from fastapi import APIRouter, Header, HTTPException

from app.config import settings
from app.services.air import fetch_air_quality
from app.services.alerts_eval import (
    evaluate_quake_alerts,
    evaluate_weather_air_alerts,
    is_in_cooldown,
)
from app.services.push import send_fcm_push
from app.services.quakes import fetch_usgs_feed, filter_quakes
from app.services.store import (
    add_alert_history,
    delete_subscription,
    get_cooldown_timestamp,
    list_subscriptions,
    set_cooldown_timestamp,
)
from app.services.weather import fetch_weather

router = APIRouter(prefix="/api/cron", tags=["cron"])


@router.post("/check")
async def run_cron_check(
    x_cron_secret: str | None = Header(default=None, alias="X-Cron-Secret"),
) -> dict[str, int | bool]:
    """Evaluate all saved subscriptions against weather, air, and USGS quakes."""
    expected = settings.cron_secret
    if not expected or not x_cron_secret or not hmac.compare_digest(x_cron_secret, expected):
        raise HTTPException(status_code=401, detail="Invalid or missing cron secret")

    subs = list_subscriptions()
    if not subs:
        return {"subscriptions": 0, "sent": 0, "skipped_cooldown": 0, "removed_invalid": 0}

    now = datetime.now(UTC)
    weather_by_cell: dict[tuple[float, float], dict] = {}
    air_by_cell: dict[tuple[float, float], dict] = {}

    try:
        quake_feed = await fetch_usgs_feed("hour")
    except (httpx.HTTPError, ValueError):
        quake_feed = {"features": []}

    sent_count = 0
    skipped_cooldown = 0
    removed_invalid = 0

    for sub in subs:
        token_id = sub.get("token_id")
        fcm_token = sub.get("fcm_token")
        lat = sub.get("lat")
        lon = sub.get("lon")
        if not token_id or not fcm_token or lat is None or lon is None:
            continue

        loc_name = sub.get("location_name") or f"({lat:.2f}, {lon:.2f})"
        prefs = sub.get("prefs") or {}
        cell = (round(float(lat), 1), round(float(lon), 1))

        if cell not in weather_by_cell:
            try:
                weather_by_cell[cell] = await fetch_weather(cell[0], cell[1])
            except (httpx.HTTPError, ValueError):
                weather_by_cell[cell] = {}

        if cell not in air_by_cell:
            try:
                air_by_cell[cell] = await fetch_air_quality(cell[0], cell[1])
            except (httpx.HTTPError, ValueError):
                air_by_cell[cell] = {}

        candidates = evaluate_weather_air_alerts(
            weather_data=weather_by_cell[cell],
            air_data=air_by_cell[cell],
            prefs=prefs,
            location_name=loc_name,
            test_mode=settings.test_mode,
        )

        quake_radius = float(prefs.get("quake_radius_km", 500))
        min_mag = 2.5 if settings.test_mode else 4.5
        matching_quakes = filter_quakes(
            quake_feed,
            lat=float(lat),
            lon=float(lon),
            radius_km=quake_radius,
            min_magnitude=min_mag,
        )
        candidates.extend(
            evaluate_quake_alerts(
                quakes=matching_quakes,
                prefs=prefs,
                location_name=loc_name,
            )
        )

        for cand in candidates:
            last_sent = get_cooldown_timestamp(token_id, cand.dedupe_key)
            if is_in_cooldown(last_sent, now, cand.cooldown_hours):
                skipped_cooldown += 1
                continue

            push_res = send_fcm_push(
                fcm_token=fcm_token,
                title=cand.title,
                body=cand.body,
                alert_type=cand.alert_type,
                url="/alerts",
            )
            if push_res.invalid_token:
                delete_subscription(token_id)
                removed_invalid += 1
                break
            if push_res.ok:
                set_cooldown_timestamp(token_id, cand.dedupe_key, now)
                add_alert_history(
                    token_id=token_id,
                    alert_type=cand.alert_type,
                    title=cand.title,
                    body=cand.body,
                    location_name=loc_name,
                    sent_at=now,
                )
                sent_count += 1

    return {
        "subscriptions": len(subs),
        "sent": sent_count,
        "skipped_cooldown": skipped_cooldown,
        "removed_invalid": removed_invalid,
        "test_mode": settings.test_mode,
    }

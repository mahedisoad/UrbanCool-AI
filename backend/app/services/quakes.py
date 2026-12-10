import math
from datetime import UTC, datetime

import httpx
from cachetools import TTLCache
from pydantic import BaseModel

from app.config import settings

USGS_HOUR_URL = "https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_hour.geojson"
USGS_DAY_URL = "https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_day.geojson"
USER_AGENT = "UrbanCoolAI/0.1"

quake_cache: TTLCache[str, dict] = TTLCache(maxsize=10, ttl=300)  # 5 min cache


class QuakeEvent(BaseModel):
    """USGS earthquake event (explicitly labeled as event notification, not early warning)."""

    id: str
    magnitude: float
    place: str
    time_utc: str
    lat: float
    lon: float
    distance_km: float
    url: str | None = None
    source: str = "USGS"
    type: str = "measured"
    note: str = "Event notification from USGS, not early warning."


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Calculate great-circle distance between two points in km."""
    r = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2.0 * r * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))


async def fetch_usgs_feed(period: str = "day") -> dict:
    """Fetch USGS earthquake GeoJSON feed with 5 min TTL cache."""
    if period in quake_cache:
        return quake_cache[period]

    url = USGS_HOUR_URL if period == "hour" else USGS_DAY_URL
    async with httpx.AsyncClient(
        timeout=settings.http_timeout_seconds,
        headers={"User-Agent": USER_AGENT},
    ) as client:
        resp = await client.get(url)
        resp.raise_for_status()
        data = resp.json()

    quake_cache[period] = data
    return data


def filter_quakes(
    feed: dict,
    *,
    lat: float,
    lon: float,
    radius_km: float = 500.0,
    min_magnitude: float = 4.5,
) -> list[QuakeEvent]:
    """Filter USGS GeoJSON features by distance and minimum magnitude."""
    events: list[QuakeEvent] = []
    for feat in feed.get("features", []):
        props = feat.get("properties") or {}
        geom = feat.get("geometry") or {}
        coords = geom.get("coordinates") or []
        mag = props.get("mag")
        if mag is None or len(coords) < 2:
            continue
        mag_f = float(mag)
        if mag_f < min_magnitude:
            continue

        q_lon, q_lat = float(coords[0]), float(coords[1])
        dist = haversine_km(lat, lon, q_lat, q_lon)
        if dist > radius_km:
            continue

        ts_ms = props.get("time")
        time_utc = (
            datetime.fromtimestamp(ts_ms / 1000.0, tz=UTC).isoformat()
            if isinstance(ts_ms, (int, float))
            else datetime.now(UTC).isoformat()
        )
        events.append(
            QuakeEvent(
                id=str(feat.get("id") or f"{q_lat}_{q_lon}_{ts_ms}"),
                magnitude=round(mag_f, 1),
                place=str(props.get("place") or "Unknown location"),
                time_utc=time_utc,
                lat=q_lat,
                lon=q_lon,
                distance_km=round(dist, 1),
                url=props.get("url"),
            )
        )

    events.sort(key=lambda e: e.time_utc, reverse=True)
    return events

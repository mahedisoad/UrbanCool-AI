import httpx

from app.config import settings
from app.models.schemas import GeocodeResult
from app.services.cache import geocode_cache

GEOCODE_URL = "https://geocoding-api.open-meteo.com/v1/search"
USER_AGENT = "UrbanCoolAI/0.1"


async def search_places(query: str, count: int = 5) -> list[GeocodeResult]:
    """Search places via Open-Meteo Geocoding API with 24h cache."""
    normalized = query.strip().lower()
    if not normalized:
        return []

    cache_key = f"{normalized}:{count}"
    if cache_key in geocode_cache:
        return geocode_cache[cache_key]

    async with httpx.AsyncClient(
        timeout=settings.http_timeout_seconds,
        headers={"User-Agent": USER_AGENT},
    ) as client:
        response = await client.get(
            GEOCODE_URL,
            params={"name": query.strip(), "count": count, "language": "en", "format": "json"},
        )
        response.raise_for_status()
        payload = response.json()

    results = [
        GeocodeResult(
            name=item["name"],
            country=item.get("country"),
            admin1=item.get("admin1"),
            lat=float(item["latitude"]),
            lon=float(item["longitude"]),
        )
        for item in payload.get("results", [])
        if "name" in item and "latitude" in item and "longitude" in item
    ]
    geocode_cache[cache_key] = results
    return results

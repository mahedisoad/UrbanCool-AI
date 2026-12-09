import httpx

from app.config import settings
from app.services.cache import air_cache, coord_key

AIR_QUALITY_URL = "https://air-quality-api.open-meteo.com/v1/air-quality"
USER_AGENT = "UrbanCoolAI/0.1"

AIR_FIELDS = (
    "us_aqi,pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone"
)


async def fetch_air_quality(lat: float, lon: float) -> dict:
    """Fetch current air quality from Open-Meteo CAMS model with 30 min cache."""
    key = coord_key(lat, lon)
    if key in air_cache:
        return air_cache[key]

    async with httpx.AsyncClient(
        timeout=settings.http_timeout_seconds,
        headers={"User-Agent": USER_AGENT},
    ) as client:
        response = await client.get(
            AIR_QUALITY_URL,
            params={
                "latitude": lat,
                "longitude": lon,
                "current": AIR_FIELDS,
                "timezone": "auto",
            },
        )
        response.raise_for_status()
        data = response.json()

    air_cache[key] = data
    return data

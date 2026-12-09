import httpx

from app.config import settings
from app.services.cache import coord_key, weather_cache

FORECAST_URL = "https://api.open-meteo.com/v1/forecast"
USER_AGENT = "UrbanCoolAI/0.1"

CURRENT_FIELDS = (
    "temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,"
    "wind_speed_10m,wind_direction_10m,wind_gusts_10m,cloud_cover"
)

HOURLY_FIELDS = (
    "temperature_2m,relative_humidity_2m,precipitation_probability,"
    "weather_code,uv_index,cloud_cover"
)


async def fetch_weather(lat: float, lon: float) -> dict:
    """Fetch current and hourly forecast from Open-Meteo with 10 min cache."""
    key = coord_key(lat, lon)
    if key in weather_cache:
        return weather_cache[key]

    async with httpx.AsyncClient(
        timeout=settings.http_timeout_seconds,
        headers={"User-Agent": USER_AGENT},
    ) as client:
        response = await client.get(
            FORECAST_URL,
            params={
                "latitude": lat,
                "longitude": lon,
                "current": CURRENT_FIELDS,
                "hourly": HOURLY_FIELDS,
                "timezone": "auto",
                "forecast_days": 2,
            },
        )
        response.raise_for_status()
        data = response.json()

    weather_cache[key] = data
    return data

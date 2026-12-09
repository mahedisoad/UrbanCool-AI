from typing import Literal

from pydantic import BaseModel, Field

DataType = Literal["measured", "forecast_model", "modeled", "satellite_derived"]
Severity = Literal["info", "caution", "warning", "danger"]


class Value(BaseModel):
    """Standard honest measurement wrapper required for every displayed value."""

    value: float | str | None = None
    unit: str
    source: str
    type: DataType
    observed_at: str | None = None
    available: bool


class GeocodeResult(BaseModel):
    """Geocoded place result from Open-Meteo."""

    name: str
    country: str | None = None
    admin1: str | None = None
    lat: float
    lon: float


class HourlyForecastPoint(BaseModel):
    """Single hourly forecast point."""

    time: str
    temperature_c: Value
    rain_probability_pct: Value
    uv_index: Value
    weather_code: Value


class Recommendation(BaseModel):
    """Rule-based environmental guidance card."""

    id: str
    severity: Severity
    title: str
    text: str
    trigger_value: str | None = None


class MonitorResponse(BaseModel):
    """Full monitor response for a coordinate pair (excludes O2 and CO2)."""

    lat: float = Field(..., ge=-90, le=90)
    lon: float = Field(..., ge=-180, le=180)
    timezone: str | None = None
    fetched_at: str

    # Weather & heat
    temperature_c: Value
    feels_like_c: Value
    humidity_pct: Value
    wind_speed_kmh: Value
    wind_direction_deg: Value
    wind_gusts_kmh: Value
    weather_code: Value
    cloud_cover_pct: Value
    uv_index: Value
    rain_probability_pct: Value
    heat_index_c: Value
    heat_index_category: Value
    heat_index_note: str | None = None

    # Air quality (no O2 or CO2)
    us_aqi: Value
    pm2_5: Value
    pm10: Value
    ozone: Value
    no2: Value
    so2: Value
    co: Value

    hourly_forecast: list[HourlyForecastPoint]
    recommendations: list[Recommendation]
    warnings: list[str] = Field(default_factory=list)

from datetime import UTC, datetime

import httpx
from fastapi import APIRouter, HTTPException, Query

from app.models.schemas import (
    DataType,
    GeocodeResult,
    HourlyForecastPoint,
    MonitorResponse,
    Value,
)
from app.services.air import fetch_air_quality
from app.services.geocode import search_places
from app.services.heat import compute_heat_index
from app.services.rules import evaluate_rules
from app.services.weather import fetch_weather

router = APIRouter(prefix="/api", tags=["monitor"])


def _make_value(
    raw: float | str | None,
    *,
    unit: str,
    source: str,
    data_type: DataType,
    observed_at: str | None,
) -> Value:
    """Wrap a raw reading in a Value object, marking null values unavailable."""
    if raw is None:
        return Value(
            value=None,
            unit=unit,
            source=source,
            type=data_type,
            observed_at=observed_at,
            available=False,
        )
    val: float | str = float(raw) if isinstance(raw, (int, float)) else raw
    return Value(
        value=val,
        unit=unit,
        source=source,
        type=data_type,
        observed_at=observed_at,
        available=True,
    )


def _find_current_hour_index(times: list[str], current_time: str | None) -> int:
    """Find the hourly index matching or immediately following current_time."""
    if not times or not current_time:
        return 0
    current_hour_prefix = current_time[:13]  # YYYY-MM-DDTHH
    for idx, t in enumerate(times):
        if t[:13] >= current_hour_prefix:
            return idx
    return 0


def _hourly_at(hourly: dict, field: str, index: int) -> float | None:
    arr = hourly.get(field)
    if isinstance(arr, list) and 0 <= index < len(arr):
        val = arr[index]
        return float(val) if val is not None else None
    return None


@router.get("/geocode", response_model=list[GeocodeResult])
async def geocode(
    q: str = Query(..., min_length=1, max_length=120, description="Place name to search"),
) -> list[GeocodeResult]:
    """Search locations using Open-Meteo Geocoding API."""
    try:
        return await search_places(q)
    except (httpx.HTTPError, ValueError) as exc:
        raise HTTPException(
            status_code=502,
            detail="Geocoding service is temporarily unavailable.",
        ) from exc


@router.get("/monitor", response_model=MonitorResponse)
async def monitor(
    lat: float = Query(..., ge=-90, le=90),
    lon: float = Query(..., ge=-180, le=180),
) -> MonitorResponse:
    """Return weather, air quality, heat index, 24h forecast, and advice."""
    warnings: list[str] = []
    weather_data: dict = {}
    air_data: dict = {}

    try:
        weather_data = await fetch_weather(lat, lon)
    except (httpx.HTTPError, ValueError):
        warnings.append("Weather forecast service is temporarily unavailable.")

    try:
        air_data = await fetch_air_quality(lat, lon)
    except (httpx.HTTPError, ValueError):
        warnings.append("Air quality service is temporarily unavailable.")

    current_w = weather_data.get("current", {}) if isinstance(weather_data, dict) else {}
    hourly_w = weather_data.get("hourly", {}) if isinstance(weather_data, dict) else {}
    w_time = current_w.get("time")

    hourly_times: list[str] = hourly_w.get("time", []) if isinstance(hourly_w, dict) else []
    start_idx = _find_current_hour_index(hourly_times, w_time)

    current_uv = _hourly_at(hourly_w, "uv_index", start_idx)
    current_rain_prob = _hourly_at(hourly_w, "precipitation_probability", start_idx)
    uv_time = hourly_times[start_idx] if start_idx < len(hourly_times) else w_time

    temp_raw = current_w.get("temperature_2m")
    hum_raw = current_w.get("relative_humidity_2m")

    if temp_raw is not None and hum_raw is not None:
        hi = compute_heat_index(float(temp_raw), float(hum_raw))
        hi_val = _make_value(
            hi.heat_index_c,
            unit="C",
            source="NWS Rothfusz (from Open-Meteo)",
            data_type="forecast_model",
            observed_at=w_time,
        )
        hi_cat_val = _make_value(
            hi.category,
            unit="category",
            source="NWS Rothfusz (from Open-Meteo)",
            data_type="forecast_model",
            observed_at=w_time,
        )
        hi_note = hi.note
        hi_num: float | None = hi.heat_index_c
    else:
        hi_val = _make_value(
            None,
            unit="C",
            source="NWS Rothfusz (from Open-Meteo)",
            data_type="forecast_model",
            observed_at=w_time,
        )
        hi_cat_val = _make_value(
            None,
            unit="category",
            source="NWS Rothfusz (from Open-Meteo)",
            data_type="forecast_model",
            observed_at=w_time,
        )
        hi_note = None
        hi_num = None

    # Build 24h forecast strip
    forecast_points: list[HourlyForecastPoint] = []
    for i in range(start_idx, min(start_idx + 24, len(hourly_times))):
        t_str = hourly_times[i]
        forecast_points.append(
            HourlyForecastPoint(
                time=t_str,
                temperature_c=_make_value(
                    _hourly_at(hourly_w, "temperature_2m", i),
                    unit="C",
                    source="Open-Meteo",
                    data_type="forecast_model",
                    observed_at=t_str,
                ),
                rain_probability_pct=_make_value(
                    _hourly_at(hourly_w, "precipitation_probability", i),
                    unit="%",
                    source="Open-Meteo",
                    data_type="forecast_model",
                    observed_at=t_str,
                ),
                uv_index=_make_value(
                    _hourly_at(hourly_w, "uv_index", i),
                    unit="index",
                    source="Open-Meteo",
                    data_type="forecast_model",
                    observed_at=t_str,
                ),
                weather_code=_make_value(
                    _hourly_at(hourly_w, "weather_code", i),
                    unit="wmo_code",
                    source="Open-Meteo",
                    data_type="forecast_model",
                    observed_at=t_str,
                ),
            )
        )

    current_a = air_data.get("current", {}) if isinstance(air_data, dict) else {}
    a_time = current_a.get("time")

    us_aqi_raw = current_a.get("us_aqi")
    wind_speed_raw = current_w.get("wind_speed_10m")
    wind_gusts_raw = current_w.get("wind_gusts_10m")

    recommendations = evaluate_rules(
        temperature_c=float(temp_raw) if temp_raw is not None else None,
        humidity_pct=float(hum_raw) if hum_raw is not None else None,
        heat_index_c=hi_num,
        uv_index=current_uv,
        rain_probability_pct=current_rain_prob,
        us_aqi=float(us_aqi_raw) if us_aqi_raw is not None else None,
        wind_speed_kmh=float(wind_speed_raw) if wind_speed_raw is not None else None,
        wind_gusts_kmh=float(wind_gusts_raw) if wind_gusts_raw is not None else None,
    )

    return MonitorResponse(
        lat=lat,
        lon=lon,
        timezone=weather_data.get("timezone") if isinstance(weather_data, dict) else None,
        fetched_at=datetime.now(UTC).isoformat(),
        temperature_c=_make_value(
            temp_raw, unit="C", source="Open-Meteo", data_type="forecast_model", observed_at=w_time
        ),
        feels_like_c=_make_value(
            current_w.get("apparent_temperature"),
            unit="C",
            source="Open-Meteo",
            data_type="forecast_model",
            observed_at=w_time,
        ),
        humidity_pct=_make_value(
            hum_raw, unit="%", source="Open-Meteo", data_type="forecast_model", observed_at=w_time
        ),
        wind_speed_kmh=_make_value(
            wind_speed_raw,
            unit="km/h",
            source="Open-Meteo",
            data_type="forecast_model",
            observed_at=w_time,
        ),
        wind_direction_deg=_make_value(
            current_w.get("wind_direction_10m"),
            unit="deg",
            source="Open-Meteo",
            data_type="forecast_model",
            observed_at=w_time,
        ),
        wind_gusts_kmh=_make_value(
            wind_gusts_raw,
            unit="km/h",
            source="Open-Meteo",
            data_type="forecast_model",
            observed_at=w_time,
        ),
        weather_code=_make_value(
            current_w.get("weather_code"),
            unit="wmo_code",
            source="Open-Meteo",
            data_type="forecast_model",
            observed_at=w_time,
        ),
        cloud_cover_pct=_make_value(
            current_w.get("cloud_cover"),
            unit="%",
            source="Open-Meteo",
            data_type="forecast_model",
            observed_at=w_time,
        ),
        uv_index=_make_value(
            current_uv,
            unit="index",
            source="Open-Meteo",
            data_type="forecast_model",
            observed_at=uv_time,
        ),
        rain_probability_pct=_make_value(
            current_rain_prob,
            unit="%",
            source="Open-Meteo",
            data_type="forecast_model",
            observed_at=uv_time,
        ),
        heat_index_c=hi_val,
        heat_index_category=hi_cat_val,
        heat_index_note=hi_note,
        us_aqi=_make_value(
            us_aqi_raw,
            unit="US AQI",
            source="Open-Meteo CAMS",
            data_type="modeled",
            observed_at=a_time,
        ),
        pm2_5=_make_value(
            current_a.get("pm2_5"),
            unit="ug/m3",
            source="Open-Meteo CAMS",
            data_type="modeled",
            observed_at=a_time,
        ),
        pm10=_make_value(
            current_a.get("pm10"),
            unit="ug/m3",
            source="Open-Meteo CAMS",
            data_type="modeled",
            observed_at=a_time,
        ),
        ozone=_make_value(
            current_a.get("ozone"),
            unit="ug/m3",
            source="Open-Meteo CAMS",
            data_type="modeled",
            observed_at=a_time,
        ),
        no2=_make_value(
            current_a.get("nitrogen_dioxide"),
            unit="ug/m3",
            source="Open-Meteo CAMS",
            data_type="modeled",
            observed_at=a_time,
        ),
        so2=_make_value(
            current_a.get("sulphur_dioxide"),
            unit="ug/m3",
            source="Open-Meteo CAMS",
            data_type="modeled",
            observed_at=a_time,
        ),
        co=_make_value(
            current_a.get("carbon_monoxide"),
            unit="ug/m3",
            source="Open-Meteo CAMS",
            data_type="modeled",
            observed_at=a_time,
        ),
        hourly_forecast=forecast_points,
        recommendations=recommendations,
        warnings=warnings,
    )

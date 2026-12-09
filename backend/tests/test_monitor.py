import httpx
import respx
from fastapi.testclient import TestClient

from app.main import app
from app.services.air import AIR_QUALITY_URL
from app.services.cache import air_cache, geocode_cache, weather_cache
from app.services.geocode import GEOCODE_URL
from app.services.weather import FORECAST_URL

client = TestClient(app)


def _clear_caches() -> None:
    weather_cache.clear()
    air_cache.clear()
    geocode_cache.clear()


def _sample_weather_payload() -> dict:
    times = [f"2026-12-09T{h:02d}:00" for h in range(24)] + [
        f"2026-12-10T{h:02d}:00" for h in range(24)
    ]
    return {
        "timezone": "Asia/Dhaka",
        "current": {
            "time": "2026-12-09T14:00",
            "temperature_2m": 31.0,
            "relative_humidity_2m": 65.0,
            "apparent_temperature": 34.5,
            "weather_code": 2,
            "wind_speed_10m": 12.0,
            "wind_direction_10m": 180.0,
            "wind_gusts_10m": 20.0,
            "cloud_cover": 30.0,
        },
        "hourly": {
            "time": times,
            "temperature_2m": [28.0 + (i % 6) for i in range(48)],
            "relative_humidity_2m": [65.0 for _ in range(48)],
            "precipitation_probability": [20.0 for _ in range(48)],
            "weather_code": [2 for _ in range(48)],
            "uv_index": [6.5 for _ in range(48)],
            "cloud_cover": [30.0 for _ in range(48)],
        },
    }


def _sample_air_payload() -> dict:
    return {
        "current": {
            "time": "2026-12-09T14:00",
            "us_aqi": 142,
            "pm10": 88.0,
            "pm2_5": 52.0,
            "carbon_monoxide": 450.0,
            "nitrogen_dioxide": 25.0,
            "sulphur_dioxide": 8.0,
            "ozone": 60.0,
        }
    }


@respx.mock
def test_geocode_success() -> None:
    _clear_caches()
    respx.get(GEOCODE_URL).mock(
        return_value=httpx.Response(
            200,
            json={
                "results": [
                    {
                        "name": "Savar",
                        "country": "Bangladesh",
                        "admin1": "Dhaka Division",
                        "latitude": 23.8583,
                        "longitude": 90.2667,
                    }
                ]
            },
        )
    )
    resp = client.get("/api/geocode", params={"q": "Savar"})
    assert resp.status_code == 200
    data = resp.json()
    assert len(data) == 1
    assert data[0]["name"] == "Savar"
    assert data[0]["lat"] == 23.8583


@respx.mock
def test_monitor_full_response_has_value_objects_and_no_o2_co2() -> None:
    _clear_caches()
    respx.get(FORECAST_URL).mock(return_value=httpx.Response(200, json=_sample_weather_payload()))
    respx.get(AIR_QUALITY_URL).mock(return_value=httpx.Response(200, json=_sample_air_payload()))

    resp = client.get("/api/monitor", params={"lat": 23.85, "lon": 90.26})
    assert resp.status_code == 200
    body = resp.json()

    assert body["temperature_c"]["available"] is True
    assert body["temperature_c"]["source"] == "Open-Meteo"
    assert body["temperature_c"]["type"] == "forecast_model"
    assert body["temperature_c"]["unit"] == "C"
    assert body["temperature_c"]["observed_at"] == "2026-12-09T14:00"

    assert body["us_aqi"]["available"] is True
    assert body["us_aqi"]["source"] == "Open-Meteo CAMS"
    assert body["us_aqi"]["type"] == "modeled"

    assert len(body["hourly_forecast"]) == 24
    assert len(body["recommendations"]) >= 1
    assert "o2" not in body
    assert "co2" not in body


@respx.mock
def test_monitor_missing_fields_mark_available_false() -> None:
    _clear_caches()
    weather = _sample_weather_payload()
    weather["current"]["wind_gusts_10m"] = None
    air = _sample_air_payload()
    air["current"]["pm10"] = None

    respx.get(FORECAST_URL).mock(return_value=httpx.Response(200, json=weather))
    respx.get(AIR_QUALITY_URL).mock(return_value=httpx.Response(200, json=air))

    resp = client.get("/api/monitor", params={"lat": 23.85, "lon": 90.26})
    assert resp.status_code == 200
    body = resp.json()
    assert body["wind_gusts_kmh"]["available"] is False
    assert body["wind_gusts_kmh"]["value"] is None
    assert body["pm10"]["available"] is False
    assert body["pm10"]["value"] is None


@respx.mock
def test_monitor_air_failure_returns_graceful_partial_response() -> None:
    _clear_caches()
    respx.get(FORECAST_URL).mock(return_value=httpx.Response(200, json=_sample_weather_payload()))
    respx.get(AIR_QUALITY_URL).mock(side_effect=httpx.TimeoutException("timeout"))

    resp = client.get("/api/monitor", params={"lat": 51.51, "lon": -0.13})
    assert resp.status_code == 200
    body = resp.json()
    assert body["temperature_c"]["available"] is True
    assert body["us_aqi"]["available"] is False
    assert any("Air quality" in w for w in body["warnings"])


def test_monitor_rejects_out_of_range_coordinates() -> None:
    assert client.get("/api/monitor", params={"lat": 95, "lon": 90}).status_code == 422
    assert client.get("/api/monitor", params={"lat": 23, "lon": 185}).status_code == 422
    assert client.get("/api/geocode", params={"q": ""}).status_code == 422

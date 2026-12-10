from datetime import UTC, datetime, timedelta

from app.services.alerts_eval import (
    evaluate_quake_alerts,
    evaluate_weather_air_alerts,
    is_in_cooldown,
)
from app.services.quakes import QuakeEvent


def test_cooldown_with_mocked_time() -> None:
    now = datetime(2026, 12, 10, 12, 0, tzinfo=UTC)
    assert is_in_cooldown(None, now, 6.0) is False
    # 5 hours ago < 6h cooldown -> still in cooldown
    assert is_in_cooldown(now - timedelta(hours=5), now, 6.0) is True
    # 6 hours 1 minute ago >= 6h cooldown -> expired
    assert is_in_cooldown(now - timedelta(hours=6, minutes=1), now, 6.0) is False
    # Event-based dedupe (None) never resends even days later
    assert is_in_cooldown(now - timedelta(days=30), now, None) is True


def test_evaluate_all_weather_and_air_alerts() -> None:
    weather = {
        "current": {
            "temperature_2m": 38.0,
            "relative_humidity_2m": 75.0,  # Rothfusz > 46 C
            "weather_code": 95,  # thunderstorm
            "wind_gusts_10m": 65.0,
        },
        "hourly": {
            "time": [
                "2026-12-10T12:00",
                "2026-12-10T13:00",
                "2026-12-10T14:00",
                "2026-12-11T12:00",
            ],
            "temperature_2m": [36.0, 36.0, 36.0, 36.0],
            "relative_humidity_2m": [70.0, 70.0, 70.0, 70.0],
            "precipitation_probability": [70.0, 40.0, 20.0, 10.0],
            "cloud_cover": [95.0, 92.0, 91.0, 50.0],
        },
    }
    air = {"current": {"us_aqi": 165}}
    prefs = {
        "rain": True,
        "storm": True,
        "cloudy": True,
        "heatwave": True,
        "extreme_heat": True,
        "unhealthy_air": True,
        "rain_threshold_pct": 60,
        "aqi_threshold": 151,
    }

    cands = evaluate_weather_air_alerts(
        weather_data=weather,
        air_data=air,
        prefs=prefs,
        location_name="Savar",
        test_mode=False,
    )
    types = {c.alert_type for c in cands}
    assert types == {
        "rain",
        "storm",
        "cloudy",
        "extreme_heat",
        "heatwave",
        "unhealthy_air",
    }


def test_test_mode_lowers_rain_threshold() -> None:
    weather = {
        "current": {"temperature_2m": 22.0, "relative_humidity_2m": 50.0},
        "hourly": {"precipitation_probability": [15.0, 5.0, 0.0]},
    }
    cands = evaluate_weather_air_alerts(
        weather_data=weather,
        air_data={},
        prefs={"rain": True, "rain_threshold_pct": 60},
        location_name="Savar",
        test_mode=True,
    )
    assert [c.alert_type for c in cands] == ["rain"]


def test_quake_alert_contains_usgs_disclaimer() -> None:
    q = QuakeEvent(
        id="us1234",
        magnitude=5.2,
        place="Near Dhaka",
        time_utc="2026-12-10T04:00:00+00:00",
        lat=23.9,
        lon=90.3,
        distance_km=25.0,
    )
    cands = evaluate_quake_alerts(
        quakes=[q], prefs={"earthquake": True}, location_name="Savar"
    )
    assert len(cands) == 1
    assert "Event notification from USGS, not early warning" in cands[0].body
    assert cands[0].cooldown_hours is None

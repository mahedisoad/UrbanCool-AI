from datetime import datetime
from unittest.mock import patch

import httpx
import respx
from fastapi.testclient import TestClient

from app.config import settings
from app.main import app
from app.services.air import AIR_QUALITY_URL
from app.services.cache import air_cache, weather_cache
from app.services.push import PushResult
from app.services.quakes import USGS_DAY_URL, USGS_HOUR_URL, quake_cache
from app.services.weather import FORECAST_URL

client = TestClient(app)


@respx.mock
def test_quakes_endpoint_filters_distance_and_magnitude() -> None:
    quake_cache.clear()
    respx.get(USGS_DAY_URL).mock(
        return_value=httpx.Response(
            200,
            json={
                "features": [
                    {
                        "id": "near_strong",
                        "properties": {"mag": 5.0, "place": "Near Savar", "time": 1765339200000},
                        "geometry": {"coordinates": [90.3, 23.9, 10.0]},
                    },
                    {
                        "id": "near_weak",
                        "properties": {"mag": 3.2, "place": "Weak", "time": 1765339200000},
                        "geometry": {"coordinates": [90.3, 23.9, 10.0]},
                    },
                    {
                        "id": "far_strong",
                        "properties": {"mag": 6.5, "place": "Far away", "time": 1765339200000},
                        "geometry": {"coordinates": [140.0, 35.0, 10.0]},
                    },
                ]
            },
        )
    )

    resp = client.get("/api/quakes", params={"lat": 23.85, "lon": 90.26, "radius_km": 500})
    assert resp.status_code == 200
    data = resp.json()
    assert len(data) == 1
    assert data[0]["id"] == "near_strong"
    assert "not early warning" in data[0]["note"]


def test_cron_requires_valid_secret() -> None:
    with patch.object(settings, "cron_secret", "super-secret"):
        assert client.post("/api/cron/check").status_code == 401
        assert (
            client.post("/api/cron/check", headers={"X-Cron-Secret": "wrong"}).status_code
            == 401
        )


@respx.mock
def test_cron_sends_once_and_respects_cooldown_a6() -> None:
    weather_cache.clear()
    air_cache.clear()
    quake_cache.clear()

    respx.get(FORECAST_URL).mock(
        return_value=httpx.Response(
            200,
            json={
                "current": {"temperature_2m": 25.0, "relative_humidity_2m": 60.0},
                "hourly": {"precipitation_probability": [75.0, 60.0, 40.0]},
            },
        )
    )
    respx.get(AIR_QUALITY_URL).mock(return_value=httpx.Response(200, json={"current": {}}))
    respx.get(USGS_HOUR_URL).mock(return_value=httpx.Response(200, json={"features": []}))

    cooldowns: dict[tuple[str, str], datetime] = {}
    history: list[dict] = []

    def fake_get_cd(tid: str, key: str):
        return cooldowns.get((tid, key))

    def fake_set_cd(tid: str, key: str, dt: datetime):
        cooldowns[(tid, key)] = dt

    def fake_add_hist(**kwargs):
        history.append(kwargs)

    fake_sub = [
        {
            "token_id": "tok12345678",
            "fcm_token": "fake_fcm_token_value",
            "lat": 23.85,
            "lon": 90.26,
            "location_name": "Savar",
            "prefs": {"rain": True, "rain_threshold_pct": 60},
        }
    ]

    with (
        patch.object(settings, "cron_secret", "cron-ok"),
        patch.object(settings, "test_mode", False),
        patch("app.routers.cron.list_subscriptions", return_value=fake_sub),
        patch("app.routers.cron.get_cooldown_timestamp", side_effect=fake_get_cd),
        patch("app.routers.cron.set_cooldown_timestamp", side_effect=fake_set_cd),
        patch("app.routers.cron.add_alert_history", side_effect=fake_add_hist),
        patch("app.routers.cron.send_fcm_push", return_value=PushResult(ok=True)),
    ):
        r1 = client.post("/api/cron/check", headers={"X-Cron-Secret": "cron-ok"})
        assert r1.status_code == 200
        assert r1.json()["sent"] == 1
        assert r1.json()["skipped_cooldown"] == 0

        # Second run immediately after must be suppressed by 6h cooldown
        r2 = client.post("/api/cron/check", headers={"X-Cron-Secret": "cron-ok"})
        assert r2.status_code == 200
        assert r2.json()["sent"] == 0
        assert r2.json()["skipped_cooldown"] == 1
        assert len(history) == 1

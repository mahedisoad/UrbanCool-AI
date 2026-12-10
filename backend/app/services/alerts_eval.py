from dataclasses import dataclass
from datetime import datetime, timedelta

from app.services.heat import compute_heat_index
from app.services.quakes import QuakeEvent

COOLDOWN_HOURS: dict[str, float] = {
    "rain": 6.0,
    "storm": 6.0,
    "cloudy": 6.0,
    "heatwave": 12.0,
    "extreme_heat": 12.0,
    "unhealthy_air": 6.0,
}

THUNDERSTORM_CODES = {95, 96, 99}


@dataclass(frozen=True)
class AlertCandidate:
    """Alert ready to be checked against cooldowns and pushed."""

    alert_type: str
    title: str
    body: str
    dedupe_key: str
    cooldown_hours: float | None  # None = permanent per-event dedupe (e.g., quake)


def is_in_cooldown(
    last_sent: datetime | None,
    now: datetime,
    cooldown_hours: float | None,
) -> bool:
    """Return True if an alert should be suppressed due to cooldown/dedupe."""
    if last_sent is None:
        return False
    if cooldown_hours is None:
        # Event-based dedupe (e.g., earthquake event id): never resend once sent
        return True
    return (now - last_sent) < timedelta(hours=cooldown_hours)


def evaluate_weather_air_alerts(
    *,
    weather_data: dict,
    air_data: dict,
    prefs: dict,
    location_name: str,
    test_mode: bool = False,
) -> list[AlertCandidate]:
    """Evaluate weather & air quality alert rules per 02_REQUIREMENTS.md (FR-A4)."""
    alerts: list[AlertCandidate] = []
    current_w = weather_data.get("current") or {}
    hourly_w = weather_data.get("hourly") or {}
    current_a = air_data.get("current") or {}

    rain_thresh = 10.0 if test_mode else float(prefs.get("rain_threshold_pct", 60))
    aqi_thresh = 20.0 if test_mode else float(prefs.get("aqi_threshold", 151))
    cloud_thresh = 20.0 if test_mode else 90.0
    gust_thresh = 20.0 if test_mode else 60.0
    heatwave_thresh = 25.0 if test_mode else 40.0
    extreme_heat_thresh = 30.0 if test_mode else 46.0

    # Next 3 hours from hourly forecast
    probs = (hourly_w.get("precipitation_probability") or [])[:3]
    clouds = (hourly_w.get("cloud_cover") or [])[:3]
    h_temps = hourly_w.get("temperature_2m") or []
    h_hums = hourly_w.get("relative_humidity_2m") or []

    # 1. Rain
    if prefs.get("rain", True) and probs:
        max_rain = max(float(p) for p in probs if p is not None) if any(p is not None for p in probs) else 0.0
        if max_rain >= rain_thresh:
            alerts.append(
                AlertCandidate(
                    alert_type="rain",
                    title=f"Rain alert for {location_name}",
                    body=f"Rain probability reaches {round(max_rain)}% in the next 3 hours (Open-Meteo forecast).",
                    dedupe_key="rain",
                    cooldown_hours=COOLDOWN_HOURS["rain"],
                )
            )

    # 2. Storm (thunderstorm code or gust >= 60 km/h)
    if prefs.get("storm", True):
        w_code = current_w.get("weather_code")
        gust = current_w.get("wind_gusts_10m")
        is_thunder = w_code is not None and int(w_code) in THUNDERSTORM_CODES
        is_gusty = gust is not None and float(gust) >= gust_thresh
        if is_thunder or is_gusty:
            detail = (
                "Thunderstorm conditions reported"
                if is_thunder
                else f"Wind gusts up to {round(float(gust))} km/h"
            )
            alerts.append(
                AlertCandidate(
                    alert_type="storm",
                    title=f"Storm alert for {location_name}",
                    body=f"{detail} (Open-Meteo forecast).",
                    dedupe_key="storm",
                    cooldown_hours=COOLDOWN_HOURS["storm"],
                )
            )

    # 3. Cloudy (off by default)
    if prefs.get("cloudy", False) and clouds:
        valid_clouds = [float(c) for c in clouds if c is not None]
        if len(valid_clouds) >= 3 and all(c >= cloud_thresh for c in valid_clouds):
            alerts.append(
                AlertCandidate(
                    alert_type="cloudy",
                    title=f"Cloudy sky for {location_name}",
                    body="Cloud cover is forecast >= 90% over the next 3 hours (Open-Meteo).",
                    dedupe_key="cloudy",
                    cooldown_hours=COOLDOWN_HOURS["cloudy"],
                )
            )

    # 4. Extreme heat (>= 46 C)
    temp_now = current_w.get("temperature_2m")
    hum_now = current_w.get("relative_humidity_2m")
    if prefs.get("extreme_heat", True) and temp_now is not None and hum_now is not None:
        hi_now = compute_heat_index(float(temp_now), float(hum_now)).heat_index_c
        if hi_now >= extreme_heat_thresh:
            alerts.append(
                AlertCandidate(
                    alert_type="extreme_heat",
                    title=f"Extreme heat danger in {location_name}",
                    body=f"Heat index is {hi_now:.1f} °C. Avoid strenuous outdoor activity and stay hydrated.",
                    dedupe_key="extreme_heat",
                    cooldown_hours=COOLDOWN_HOURS["extreme_heat"],
                )
            )

    # 5. Heatwave (heat index >= 40 C across 2+ forecast days)
    if prefs.get("heatwave", True) and h_temps and h_hums:
        times = hourly_w.get("time") or []
        hot_days: set[str] = set()
        for idx, (t_val, h_val) in enumerate(zip(h_temps, h_hums, strict=False)):
            if t_val is None or h_val is None:
                continue
            hi = compute_heat_index(float(t_val), float(h_val)).heat_index_c
            if hi >= heatwave_thresh:
                day = times[idx][:10] if idx < len(times) else f"d{idx // 24}"
                hot_days.add(day)
        if len(hot_days) >= 2:
            alerts.append(
                AlertCandidate(
                    alert_type="heatwave",
                    title=f"Heatwave warning for {location_name}",
                    body=f"Heat index >= {int(heatwave_thresh)} °C forecast across {len(hot_days)} days (Open-Meteo).",
                    dedupe_key="heatwave",
                    cooldown_hours=COOLDOWN_HOURS["heatwave"],
                )
            )

    # 6. Unhealthy air
    us_aqi = current_a.get("us_aqi")
    if prefs.get("unhealthy_air", True) and us_aqi is not None and float(us_aqi) >= aqi_thresh:
        alerts.append(
            AlertCandidate(
                alert_type="unhealthy_air",
                title=f"Unhealthy air in {location_name}",
                body=f"Modeled US AQI is {round(float(us_aqi))} (Open-Meteo CAMS). Consider limiting outdoor exertion.",
                dedupe_key="unhealthy_air",
                cooldown_hours=COOLDOWN_HOURS["unhealthy_air"],
            )
        )

    return alerts


def evaluate_quake_alerts(
    *,
    quakes: list[QuakeEvent],
    prefs: dict,
    location_name: str,
) -> list[AlertCandidate]:
    """Convert matching USGS earthquakes into event notification alerts."""
    if not prefs.get("earthquake", True):
        return []
    return [
        AlertCandidate(
            alert_type="earthquake",
            title=f"Earthquake event near {location_name}: M{q.magnitude}",
            body=(
                f"M{q.magnitude} at {q.place} ({q.distance_km} km away). "
                "Event notification from USGS, not early warning."
            ),
            dedupe_key=f"quake_{q.id}",
            cooldown_hours=None,
        )
        for q in quakes
    ]

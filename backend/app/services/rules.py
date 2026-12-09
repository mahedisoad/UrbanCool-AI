from app.models.schemas import Recommendation, Severity
from app.services.heat import HEAT_CAUTION_C, HEAT_DANGER_C, HEAT_EXTREME_DANGER_C

# Rule thresholds
UV_CAUTION_THRESHOLD = 6.0
UV_WARNING_THRESHOLD = 8.0
RAIN_PROB_THRESHOLD = 50.0
AQI_SENSITIVE_THRESHOLD = 100.0
AQI_UNHEALTHY_THRESHOLD = 150.0
MUGGY_HUMIDITY_THRESHOLD = 80.0
MUGGY_TEMP_THRESHOLD = 30.0
WIND_CAUTION_SPEED_KMH = 40.0
WIND_CAUTION_GUST_KMH = 50.0
WIND_WARNING_GUST_KMH = 60.0

_SEVERITY_ORDER: dict[Severity, int] = {
    "danger": 0,
    "warning": 1,
    "caution": 2,
    "info": 3,
}


def evaluate_rules(
    *,
    temperature_c: float | None,
    humidity_pct: float | None,
    heat_index_c: float | None,
    uv_index: float | None,
    rain_probability_pct: float | None,
    us_aqi: float | None,
    wind_speed_kmh: float | None,
    wind_gusts_kmh: float | None,
) -> list[Recommendation]:
    """Pure rule engine producing sorted general-guidance recommendations."""
    recs: list[Recommendation] = []

    # Heat index rules (mutually exclusive highest tier)
    if heat_index_c is not None:
        if heat_index_c >= HEAT_EXTREME_DANGER_C:
            recs.append(
                Recommendation(
                    id="heat_extreme_danger",
                    severity="danger",
                    title="Extreme heat danger",
                    text="Heat stress risk is very high. Stay in cool or shaded spaces, drink water often, and avoid strenuous outdoor activity.",
                    trigger_value=f"{heat_index_c:.1f} °C",
                )
            )
        elif heat_index_c >= HEAT_DANGER_C:
            recs.append(
                Recommendation(
                    id="heat_danger",
                    severity="danger",
                    title="Dangerous heat index",
                    text="Limit midday outdoor exertion, wear light clothing, and take frequent water and shade breaks.",
                    trigger_value=f"{heat_index_c:.1f} °C",
                )
            )
        elif heat_index_c >= HEAT_CAUTION_C:
            recs.append(
                Recommendation(
                    id="heat_caution",
                    severity="caution",
                    title="Heat caution",
                    text="Warm conditions can feel tiring outdoors. Keep water handy and pace physical activity.",
                    trigger_value=f"{heat_index_c:.1f} °C",
                )
            )

    # Air quality rules (mutually exclusive highest tier)
    if us_aqi is not None:
        if us_aqi > AQI_UNHEALTHY_THRESHOLD:
            recs.append(
                Recommendation(
                    id="aqi_unhealthy",
                    severity="danger",
                    title="Unhealthy air quality",
                    text="Reduce prolonged or heavy outdoor exertion, keep windows closed if air feels smoky, and consider a well-fitting mask.",
                    trigger_value=f"US AQI {round(us_aqi)}",
                )
            )
        elif us_aqi > AQI_SENSITIVE_THRESHOLD:
            recs.append(
                Recommendation(
                    id="aqi_sensitive",
                    severity="warning",
                    title="Air quality unhealthy for sensitive groups",
                    text="Sensitive individuals should shorten outdoor exertion and consider wearing a mask near busy roads.",
                    trigger_value=f"US AQI {round(us_aqi)}",
                )
            )

    # UV index rule
    if uv_index is not None and uv_index >= UV_CAUTION_THRESHOLD:
        severity: Severity = "warning" if uv_index >= UV_WARNING_THRESHOLD else "caution"
        recs.append(
            Recommendation(
                id="uv_high",
                severity=severity,
                title="High UV exposure",
                text="Seek shade around midday and use sunglasses, a hat, or broad-spectrum sunscreen.",
                trigger_value=f"UV {uv_index:.1f}",
            )
        )

    # Rain probability rule
    if rain_probability_pct is not None and rain_probability_pct >= RAIN_PROB_THRESHOLD:
        recs.append(
            Recommendation(
                id="rain_likely",
                severity="caution",
                title="Rain likely",
                text="Carry an umbrella or rain layer and allow extra travel time for wet roads.",
                trigger_value=f"{round(rain_probability_pct)}%",
            )
        )

    # High humidity + warm temperature rule
    if (
        humidity_pct is not None
        and temperature_c is not None
        and humidity_pct > MUGGY_HUMIDITY_THRESHOLD
        and temperature_c > MUGGY_TEMP_THRESHOLD
    ):
        recs.append(
            Recommendation(
                id="muggy_heat",
                severity="caution",
                title="Warm and very humid",
                text="High humidity slows sweat evaporation. Rest in ventilated or shaded areas and hydrate regularly.",
                trigger_value=f"{round(humidity_pct)}% RH at {temperature_c:.1f} °C",
            )
        )

    # Strong wind / gust rule
    max_gust = wind_gusts_kmh or 0.0
    max_speed = wind_speed_kmh or 0.0
    if max_gust >= WIND_CAUTION_GUST_KMH or max_speed >= WIND_CAUTION_SPEED_KMH:
        wind_severity: Severity = "warning" if max_gust >= WIND_WARNING_GUST_KMH else "caution"
        trigger = (
            f"Gusts {max_gust:.0f} km/h"
            if max_gust >= WIND_CAUTION_GUST_KMH
            else f"Wind {max_speed:.0f} km/h"
        )
        recs.append(
            Recommendation(
                id="strong_wind",
                severity=wind_severity,
                title="Strong winds",
                text="Secure loose outdoor items and watch for blowing dust or falling branches.",
                trigger_value=trigger,
            )
        )

    if not recs:
        recs.append(
            Recommendation(
                id="all_clear",
                severity="info",
                title="Comfortable conditions",
                text="No major weather or air quality hazards are flagged right now. Normal outdoor activities are fine.",
                trigger_value=None,
            )
        )

    recs.sort(key=lambda r: _SEVERITY_ORDER[r.severity])
    return recs

from dataclasses import dataclass

# Heat index thresholds in Celsius per 04_ARCHITECTURE.md
HEAT_CAUTION_C = 32.0
HEAT_DANGER_C = 40.0
HEAT_EXTREME_DANGER_C = 46.0

# Rothfusz minimum applicability thresholds
MIN_TEMP_C = 26.7  # 80 F
MIN_RH_PCT = 40.0


@dataclass(frozen=True)
class HeatIndexResult:
    """Computed heat index value, category, and optional applicability note."""

    heat_index_c: float
    category: str
    note: str | None = None


def _c_to_f(temp_c: float) -> float:
    return temp_c * 9.0 / 5.0 + 32.0


def _f_to_c(temp_f: float) -> float:
    return (temp_f - 32.0) * 5.0 / 9.0


def classify_heat_index(hi_c: float) -> str:
    """Return NWS-aligned heat index category from Celsius value."""
    if hi_c >= HEAT_EXTREME_DANGER_C:
        return "extreme_danger"
    if hi_c >= HEAT_DANGER_C:
        return "danger"
    if hi_c >= HEAT_CAUTION_C:
        return "caution"
    return "normal"


def compute_heat_index(temp_c: float, humidity_pct: float) -> HeatIndexResult:
    """Compute NWS Rothfusz heat index in Celsius.

    Rothfusz regression applies when T >= 26.7 C (80 F) and RH >= 40%.
    Below those thresholds, heat index equals air temperature with a note.
    """
    rh = max(0.0, min(100.0, humidity_pct))

    if temp_c < MIN_TEMP_C or rh < MIN_RH_PCT:
        return HeatIndexResult(
            heat_index_c=round(temp_c, 1),
            category=classify_heat_index(temp_c),
            note="Rothfusz heat index applies at ≥ 26.7 °C and ≥ 40% humidity; showing air temperature.",
        )

    t = _c_to_f(temp_c)

    # NWS Rothfusz regression equation (Fahrenheit)
    hi_f = (
        -42.379
        + 2.04901523 * t
        + 10.14333127 * rh
        - 0.22475541 * t * rh
        - 0.00683783 * t * t
        - 0.05481717 * rh * rh
        + 0.00122874 * t * t * rh
        + 0.00085282 * t * rh * rh
        - 0.00000199 * t * t * rh * rh
    )

    # NWS standard adjustments for high humidity at moderate-high temperatures
    if rh > 85.0 and 80.0 <= t <= 87.0:
        hi_f += ((rh - 85.0) / 10.0) * ((87.0 - t) / 5.0)

    hi_c = round(_f_to_c(hi_f), 1)
    return HeatIndexResult(
        heat_index_c=hi_c,
        category=classify_heat_index(hi_c),
        note=None,
    )

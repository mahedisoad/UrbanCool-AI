from app.services.rules import evaluate_rules


def _base_kwargs() -> dict:
    return {
        "temperature_c": 24.0,
        "humidity_pct": 55.0,
        "heat_index_c": 24.0,
        "uv_index": 2.0,
        "rain_probability_pct": 10.0,
        "us_aqi": 40.0,
        "wind_speed_kmh": 10.0,
        "wind_gusts_kmh": 15.0,
    }


def test_rule_all_clear() -> None:
    recs = evaluate_rules(**_base_kwargs())
    assert [r.id for r in recs] == ["all_clear"]
    assert recs[0].severity == "info"


def test_rule_heat_caution() -> None:
    kw = _base_kwargs()
    kw["heat_index_c"] = 33.5
    recs = evaluate_rules(**kw)
    assert recs[0].id == "heat_caution"
    assert recs[0].severity == "caution"


def test_rule_heat_danger() -> None:
    kw = _base_kwargs()
    kw["heat_index_c"] = 41.2
    recs = evaluate_rules(**kw)
    assert recs[0].id == "heat_danger"
    assert recs[0].severity == "danger"


def test_rule_heat_extreme_danger() -> None:
    kw = _base_kwargs()
    kw["heat_index_c"] = 47.0
    recs = evaluate_rules(**kw)
    assert recs[0].id == "heat_extreme_danger"
    assert recs[0].severity == "danger"


def test_rule_aqi_sensitive() -> None:
    kw = _base_kwargs()
    kw["us_aqi"] = 120.0
    recs = evaluate_rules(**kw)
    assert recs[0].id == "aqi_sensitive"
    assert recs[0].severity == "warning"


def test_rule_aqi_unhealthy() -> None:
    kw = _base_kwargs()
    kw["us_aqi"] = 165.0
    recs = evaluate_rules(**kw)
    assert recs[0].id == "aqi_unhealthy"
    assert recs[0].severity == "danger"


def test_rule_uv_high_caution_and_warning() -> None:
    kw = _base_kwargs()
    kw["uv_index"] = 6.5
    recs = evaluate_rules(**kw)
    assert recs[0].id == "uv_high"
    assert recs[0].severity == "caution"

    kw["uv_index"] = 9.0
    recs_warn = evaluate_rules(**kw)
    assert recs_warn[0].id == "uv_high"
    assert recs_warn[0].severity == "warning"


def test_rule_rain_likely() -> None:
    kw = _base_kwargs()
    kw["rain_probability_pct"] = 65.0
    recs = evaluate_rules(**kw)
    assert recs[0].id == "rain_likely"
    assert recs[0].severity == "caution"


def test_rule_muggy_heat() -> None:
    kw = _base_kwargs()
    kw["temperature_c"] = 31.5
    kw["humidity_pct"] = 85.0
    recs = evaluate_rules(**kw)
    assert recs[0].id == "muggy_heat"
    assert recs[0].severity == "caution"


def test_rule_strong_wind() -> None:
    kw = _base_kwargs()
    kw["wind_gusts_kmh"] = 62.0
    recs = evaluate_rules(**kw)
    assert recs[0].id == "strong_wind"
    assert recs[0].severity == "warning"


def test_rules_sorted_by_severity() -> None:
    kw = _base_kwargs()
    kw["rain_probability_pct"] = 70.0  # caution
    kw["uv_index"] = 8.5  # warning
    kw["us_aqi"] = 180.0  # danger
    recs = evaluate_rules(**kw)
    assert [r.severity for r in recs] == ["danger", "warning", "caution"]

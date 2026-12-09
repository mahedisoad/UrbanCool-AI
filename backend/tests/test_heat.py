from app.services.heat import classify_heat_index, compute_heat_index


def test_heat_index_below_temp_threshold_returns_air_temp_with_note() -> None:
    res = compute_heat_index(22.0, 75.0)
    assert res.heat_index_c == 22.0
    assert res.category == "normal"
    assert res.note is not None


def test_heat_index_below_humidity_threshold_returns_air_temp_with_note() -> None:
    res = compute_heat_index(34.0, 25.0)
    assert res.heat_index_c == 34.0
    assert res.category == "caution"
    assert res.note is not None


def test_heat_index_rothfusz_hot_humid() -> None:
    # 35 C (95 F) at 70% RH -> NWS heat index ~50 C (extreme_danger)
    res = compute_heat_index(35.0, 70.0)
    assert res.heat_index_c > 46.0
    assert res.category == "extreme_danger"
    assert res.note is None


def test_classify_heat_index_boundaries() -> None:
    assert classify_heat_index(31.9) == "normal"
    assert classify_heat_index(32.0) == "caution"
    assert classify_heat_index(39.9) == "caution"
    assert classify_heat_index(40.0) == "danger"
    assert classify_heat_index(45.9) == "danger"
    assert classify_heat_index(46.0) == "extreme_danger"

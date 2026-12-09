import numpy as np
import xarray as xr

from app.services.green.grid import build_grid_features
from app.services.green.lst import compute_lst_c_from_arrays
from app.services.green.ndvi import compute_ndvi_from_arrays
from app.services.green.scoring import (
    classify_green,
    compute_priority_score,
    percentile_minmax_norm,
    recommend_action,
)
from app.services.green.stac import bbox_from_center, utm_epsg_from_lon_lat


def test_ndvi_math_and_cloud_masking() -> None:
    # Two time steps, 2x2 pixels
    red = np.array(
        [
            [[1000, 2000], [1000, 0]],
            [[1000, 2000], [1500, 1000]],
        ],
        dtype=np.uint16,
    )
    nir = np.array(
        [
            [[3000, 2000], [4000, 0]],
            [[3000, 2000], [4500, 3000]],
        ],
        dtype=np.uint16,
    )
    # Pixel (0,1) at t=0 is cloud (SCL=9); pixel (1,1) at t=0 is nodata (0)
    scl = np.array(
        [
            [[4, 9], [4, 0]],
            [[4, 8], [4, 4]],
        ],
        dtype=np.uint8,
    )
    ndvi, valid_pct = compute_ndvi_from_arrays(red, nir, scl)
    # (0,0): (0.3-0.1)/(0.3+0.1) = 0.5
    assert np.isclose(ndvi[0, 0], 0.5, atol=1e-4)
    # (0,1): masked in both timesteps -> NaN
    assert np.isnan(ndvi[0, 1])
    # (1,1): valid at t=1 -> 0.5
    assert np.isclose(ndvi[1, 1], 0.5, atol=1e-4)
    # 3 of 4 pixels valid = 75%
    assert valid_pct == 75.0


def test_lst_conversion_and_qa_masking() -> None:
    # DN=45000 -> 45000 * 0.00341802 + 149.0 - 273.15 = 29.6609 C
    lwir = np.array([[45000, 45000]], dtype=np.uint16)
    qa = np.array([[0, 1 << 3]], dtype=np.uint16)  # second pixel has cloud bit 3 set
    lst = compute_lst_c_from_arrays(lwir, qa)
    assert np.isclose(lst[0, 0], 29.66, atol=0.05)
    assert np.isnan(lst[0, 1])


def test_scoring_classes_and_recommendations() -> None:
    norm = percentile_minmax_norm(np.array([0.0, 0.2, 0.4, 0.8, 1.0], dtype=np.float32))
    assert np.isclose(norm[0], 0.0, atol=0.05)
    assert np.isclose(norm[-1], 1.0, atol=0.05)

    assert classify_green(0.55) == "high"
    assert classify_green(0.35) == "moderate"
    assert classify_green(0.20) == "low"
    assert classify_green(0.05) == "little_none"
    assert classify_green(None) == "unknown"

    # Water cell excluded
    assert compute_priority_score(0.1, 0.9, 0.0, is_water=True) is None

    score = compute_priority_score(0.0, 1.0, 1.0, is_water=False)
    assert score == 100.0

    assert (
        recommend_action(
            green_class="high",
            built_share=0.1,
            bare_grass_share=0.1,
            priority_score=20.0,
            is_water=False,
        )
        == "protect existing green"
    )
    assert (
        recommend_action(
            green_class="little_none",
            built_share=0.75,
            bare_grass_share=0.1,
            priority_score=75.0,
            is_water=False,
        )
        == "green roof candidate"
    )
    assert (
        recommend_action(
            green_class="low",
            built_share=0.2,
            bare_grass_share=0.5,
            priority_score=70.0,
            is_water=False,
        )
        == "plant trees"
    )
    assert (
        recommend_action(
            green_class="low",
            built_share=0.5,
            bare_grass_share=0.2,
            priority_score=55.0,
            is_water=False,
        )
        == "pocket park candidate"
    )


def test_synthetic_grid_aggregation() -> None:
    assert utm_epsg_from_lon_lat(23.85, 90.26) == "EPSG:32646"
    _, bbox_utm, utm_epsg = bbox_from_center(23.85, 90.26, 0.2)
    minx, miny, maxx, maxy = bbox_utm

    xs = np.linspace(minx + 10, maxx - 10, 10)
    ys = np.linspace(miny + 10, maxy - 10, 10)
    ndvi_da = xr.DataArray(
        np.full((10, 10), 0.25, dtype=np.float32),
        coords={"y": ys, "x": xs},
        dims=("y", "x"),
    )
    lst_da = xr.DataArray(
        np.full((10, 10), 33.5, dtype=np.float32),
        coords={"y": ys, "x": xs},
        dims=("y", "x"),
    )
    wc_da = xr.DataArray(
        np.full((10, 10), 50, dtype=np.uint8),
        coords={"y": ys, "x": xs},
        dims=("y", "x"),
    )

    features, summary = build_grid_features(
        bbox_utm=bbox_utm,
        utm_epsg=utm_epsg,
        ndvi_da=ndvi_da,
        lst_da=lst_da,
        wc_da=wc_da,
    )
    assert summary["cell_count"] == 4
    assert summary["ndvi_mean"] == 0.25
    assert summary["lst_mean_c"] == 33.5
    assert features[0]["geometry"]["type"] == "Polygon"
    assert features[0]["properties"]["green_class"] == "low"

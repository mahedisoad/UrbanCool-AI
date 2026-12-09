import numpy as np
import xarray as xr
from pyproj import Transformer

from app.services.green.scoring import (
    classify_green,
    compute_priority_score,
    percentile_minmax_norm,
    recommend_action,
)

CELL_SIZE_M = 100.0


def _cell_mean(da: xr.DataArray | None, x0: float, x1: float, y0: float, y1: float) -> float | None:
    if da is None:
        return None
    xs = da.coords["x"].values
    ys = da.coords["y"].values
    x_mask = (xs >= x0) & (xs < x1)
    y_mask = (ys >= y0) & (ys < y1)
    if not (np.any(x_mask) and np.any(y_mask)):
        # Fallback to nearest pixel center if cell is smaller than pixel
        ix = int(np.argmin(np.abs(xs - (x0 + x1) / 2.0)))
        iy = int(np.argmin(np.abs(ys - (y0 + y1) / 2.0)))
        val = float(da.values[iy, ix])
        return round(val, 4) if np.isfinite(val) else None

    sub = da.values[np.ix_(y_mask, x_mask)]
    finite = sub[np.isfinite(sub)]
    if finite.size == 0:
        return None
    return round(float(np.mean(finite)), 4)


def _cell_landcover_shares(
    wc: xr.DataArray | None, x0: float, x1: float, y0: float, y1: float
) -> dict[str, float]:
    empty = {
        "tree": 0.0,
        "grass": 0.0,
        "built_up": 0.0,
        "water": 0.0,
        "bare": 0.0,
        "crop": 0.0,
    }
    if wc is None:
        return empty

    xs = wc.coords["x"].values
    ys = wc.coords["y"].values
    x_mask = (xs >= x0) & (xs < x1)
    y_mask = (ys >= y0) & (ys < y1)
    if not (np.any(x_mask) and np.any(y_mask)):
        return empty

    sub = wc.values[np.ix_(y_mask, x_mask)]
    valid = sub[sub > 0]
    total = valid.size
    if total == 0:
        return empty

    return {
        "tree": round(float(np.count_nonzero((valid == 10) | (valid == 95)) / total), 3),
        "grass": round(float(np.count_nonzero((valid == 20) | (valid == 30)) / total), 3),
        "crop": round(float(np.count_nonzero(valid == 40) / total), 3),
        "built_up": round(float(np.count_nonzero(valid == 50) / total), 3),
        "bare": round(float(np.count_nonzero(valid == 60) / total), 3),
        "water": round(float(np.count_nonzero((valid == 80) | (valid == 90)) / total), 3),
    }


def build_grid_features(
    *,
    bbox_utm: tuple[float, float, float, float],
    utm_epsg: str,
    ndvi_da: xr.DataArray,
    lst_da: xr.DataArray | None,
    wc_da: xr.DataArray | None,
) -> tuple[list[dict], dict]:
    """Aggregate rasters into 100m UTM grid cells and score them as GeoJSON features."""
    minx, miny, maxx, maxy = bbox_utm
    x_edges = np.arange(minx, maxx, CELL_SIZE_M)
    y_edges = np.arange(miny, maxy, CELL_SIZE_M)

    raw_cells: list[dict] = []
    for row_idx, y0 in enumerate(y_edges):
        y1 = min(y0 + CELL_SIZE_M, maxy)
        for col_idx, x0 in enumerate(x_edges):
            x1 = min(x0 + CELL_SIZE_M, maxx)
            mean_ndvi = _cell_mean(ndvi_da, x0, x1, y0, y1)
            mean_lst = _cell_mean(lst_da, x0, x1, y0, y1)
            shares = _cell_landcover_shares(wc_da, x0, x1, y0, y1)
            raw_cells.append(
                {
                    "cell_id": f"r{row_idx}_c{col_idx}",
                    "bounds": (x0, y0, x1, y1),
                    "mean_ndvi": mean_ndvi,
                    "mean_lst_c": round(mean_lst, 2) if mean_lst is not None else None,
                    "shares": shares,
                }
            )

    ndvi_arr = np.array(
        [c["mean_ndvi"] if c["mean_ndvi"] is not None else np.nan for c in raw_cells],
        dtype=np.float32,
    )
    lst_arr = np.array(
        [c["mean_lst_c"] if c["mean_lst_c"] is not None else np.nan for c in raw_cells],
        dtype=np.float32,
    )

    ndvi_norm_arr = percentile_minmax_norm(ndvi_arr)
    lst_norm_arr = percentile_minmax_norm(lst_arr)

    to_4326 = Transformer.from_crs(utm_epsg, "EPSG:4326", always_xy=True)

    features: list[dict] = []
    for idx, cell in enumerate(raw_cells):
        x0, y0, x1, y1 = cell["bounds"]
        ring_utm = [(x0, y0), (x1, y0), (x1, y1), (x0, y1), (x0, y0)]
        ring_4326 = [list(to_4326.transform(px, py)) for px, py in ring_utm]
        cx, cy = to_4326.transform((x0 + x1) / 2.0, (y0 + y1) / 2.0)

        shares = cell["shares"]
        is_water = shares["water"] >= 0.5
        green_class = classify_green(cell["mean_ndvi"])

        ndvi_norm = (
            float(ndvi_norm_arr[idx]) if np.isfinite(ndvi_norm_arr[idx]) else None
        )
        lst_norm = float(lst_norm_arr[idx]) if np.isfinite(lst_norm_arr[idx]) else None

        priority = compute_priority_score(
            ndvi_norm=ndvi_norm,
            lst_norm=lst_norm,
            built_share=shares["built_up"],
            is_water=is_water,
        )
        bare_grass = shares["bare"] + shares["grass"]
        rec = recommend_action(
            green_class=green_class,
            built_share=shares["built_up"],
            bare_grass_share=bare_grass,
            priority_score=priority,
            is_water=is_water,
        )

        features.append(
            {
                "type": "Feature",
                "geometry": {"type": "Polygon", "coordinates": [ring_4326]},
                "properties": {
                    "cell_id": cell["cell_id"],
                    "center_lat": round(cy, 5),
                    "center_lon": round(cx, 5),
                    "mean_ndvi": cell["mean_ndvi"],
                    "mean_lst_c": cell["mean_lst_c"],
                    "green_class": green_class,
                    "priority_score": priority,
                    "recommendation": rec,
                    "land_cover": shares,
                },
            }
        )

    valid_ndvi = ndvi_arr[np.isfinite(ndvi_arr)]
    valid_lst = lst_arr[np.isfinite(lst_arr)]
    summary = {
        "cell_count": len(features),
        "ndvi_min": round(float(np.min(valid_ndvi)), 4) if valid_ndvi.size else None,
        "ndvi_mean": round(float(np.mean(valid_ndvi)), 4) if valid_ndvi.size else None,
        "ndvi_max": round(float(np.max(valid_ndvi)), 4) if valid_ndvi.size else None,
        "lst_min_c": round(float(np.min(valid_lst)), 2) if valid_lst.size else None,
        "lst_mean_c": round(float(np.mean(valid_lst)), 2) if valid_lst.size else None,
        "lst_max_c": round(float(np.max(valid_lst)), 2) if valid_lst.size else None,
    }
    return features, summary

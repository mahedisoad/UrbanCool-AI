from dataclasses import dataclass

import numpy as np
import odc.stac
import xarray as xr

from app.services.green.stac import date_window_str, search_stac_items

# Sentinel-2 SCL classes to mask: 3=cloud shadow, 8/9/10=clouds, 11=snow
SCL_MASK_CLASSES = (3, 8, 9, 10, 11)
REFLECTANCE_SCALE = 0.0001
S2_COLLECTION = "sentinel-2-l2a"


@dataclass
class NdviResult:
    """Sentinel-2 NDVI composite and metadata."""

    ndvi: xr.DataArray
    image_dates: list[str]
    cloud_percent: float | None
    valid_pixel_percent: float


def compute_ndvi_from_arrays(
    red: np.ndarray, nir: np.ndarray, scl: np.ndarray
) -> tuple[np.ndarray, float]:
    """Compute cloud-masked median NDVI from (time, y, x) or (y, x) arrays.

    Returns (median_ndvi_2d, valid_pixel_percent).
    """
    red_f = red.astype(np.float32) * REFLECTANCE_SCALE
    nir_f = nir.astype(np.float32) * REFLECTANCE_SCALE

    # Mask invalid SCL classes and nodata (0)
    bad_scl = np.isin(scl, SCL_MASK_CLASSES) | (scl <= 0)
    nodata = (red <= 0) & (nir <= 0)
    invalid = bad_scl | nodata

    denom = nir_f + red_f
    with np.errstate(divide="ignore", invalid="ignore"):
        ndvi = np.where((~invalid) & (denom > 0), (nir_f - red_f) / denom, np.nan)
    ndvi = np.clip(ndvi, -1.0, 1.0)

    if ndvi.ndim == 3:
        with np.errstate(all="ignore"):
            median_ndvi = np.nanmedian(ndvi, axis=0)
    else:
        median_ndvi = ndvi

    total_pixels = median_ndvi.size
    valid_pixels = int(np.count_nonzero(~np.isnan(median_ndvi)))
    valid_pct = round((valid_pixels / total_pixels) * 100.0, 1) if total_pixels > 0 else 0.0
    return median_ndvi.astype(np.float32), valid_pct


def load_sentinel2_ndvi(
    bbox_4326: tuple[float, float, float, float],
    utm_epsg: str,
    resolution: int = 20,
) -> NdviResult:
    """Load Sentinel-2 L2A and compute cloud-masked median NDVI (60d, widen to 120d)."""
    for days in (60, 120):
        items = search_stac_items(
            S2_COLLECTION,
            bbox_4326,
            datetime_range=date_window_str(days),
            query={"eo:cloud_cover": {"lt": 40}},
            limit=20,
        )
        if not items:
            continue

        ds = odc.stac.load(
            items,
            bands=["B04", "B08", "SCL"],
            bbox=bbox_4326,
            crs=utm_epsg,
            resolution=resolution,
            chunks={"x": 512, "y": 512},
        )
        red = ds["B04"].compute().values
        nir = ds["B08"].compute().values
        scl = ds["SCL"].compute().values

        median_arr, valid_pct = compute_ndvi_from_arrays(red, nir, scl)

        if valid_pct >= 50.0 or days == 120:
            ndvi_da = xr.DataArray(
                median_arr,
                coords={"y": ds.coords["y"], "x": ds.coords["x"]},
                dims=("y", "x"),
                name="ndvi",
            )
            dates = sorted(
                {item.datetime.strftime("%Y-%m-%d") for item in items if item.datetime}
            )
            clouds = [
                float(item.properties["eo:cloud_cover"])
                for item in items
                if "eo:cloud_cover" in item.properties
            ]
            mean_cloud = round(sum(clouds) / len(clouds), 1) if clouds else None
            return NdviResult(
                ndvi=ndvi_da,
                image_dates=dates,
                cloud_percent=mean_cloud,
                valid_pixel_percent=valid_pct,
            )

    raise RuntimeError("No usable Sentinel-2 L2A scenes found in the last 120 days.")

from dataclasses import dataclass

import numpy as np
import odc.stac
import xarray as xr

from app.services.green.stac import date_window_str, search_stac_items

LANDSAT_COLLECTION = "landsat-c2-l2"
# Landsat C2 L2 thermal scale & offset to Kelvin, then Celsius
LST_SCALE = 0.00341802
LST_OFFSET_K = 149.0
KELVIN_TO_C = 273.15
# QA_PIXEL bitmasks: bit0=fill, bit1=dilated cloud, bit2=cirrus, bit3=cloud, bit4=cloud shadow
QA_CLOUD_MASK = (1 << 0) | (1 << 1) | (1 << 2) | (1 << 3) | (1 << 4)


@dataclass
class LstResult:
    """Landsat Collection 2 Level 2 surface temperature composite."""

    lst_c: xr.DataArray | None
    image_dates: list[str]
    cloud_percent: float | None


def compute_lst_c_from_arrays(lwir11: np.ndarray, qa_pixel: np.ndarray) -> np.ndarray:
    """Convert Landsat lwir11 DN to Celsius and mask cloudy/fill pixels."""
    qa_int = qa_pixel.astype(np.uint16)
    bad_qa = (qa_int & QA_CLOUD_MASK) != 0
    invalid = bad_qa | (lwir11 <= 0)

    lst_c = lwir11.astype(np.float32) * LST_SCALE + LST_OFFSET_K - KELVIN_TO_C
    lst_c = np.where(~invalid, lst_c, np.nan)

    # Filter physically implausible thermal outliers
    lst_c = np.where((lst_c >= -50.0) & (lst_c <= 80.0), lst_c, np.nan)

    if lst_c.ndim == 3:
        with np.errstate(all="ignore"):
            return np.nanmedian(lst_c, axis=0).astype(np.float32)
    return lst_c.astype(np.float32)


def load_landsat_lst(
    bbox_4326: tuple[float, float, float, float],
    utm_epsg: str,
    resolution: int = 100,
) -> LstResult:
    """Load Landsat 8/9 C2 L2 lwir11 over last 90 days (cloud < 30%)."""
    items = search_stac_items(
        LANDSAT_COLLECTION,
        bbox_4326,
        datetime_range=date_window_str(90),
        query={
            "eo:cloud_cover": {"lt": 30},
            "platform": {"in": ["landsat-8", "landsat-9"]},
        },
        limit=15,
    )
    if not items:
        return LstResult(lst_c=None, image_dates=[], cloud_percent=None)

    ds = odc.stac.load(
        items,
        bands=["lwir11", "qa_pixel"],
        bbox=bbox_4326,
        crs=utm_epsg,
        resolution=resolution,
        chunks={"x": 256, "y": 256},
    )
    lwir = ds["lwir11"].compute().values
    qa = ds["qa_pixel"].compute().values

    lst_arr = compute_lst_c_from_arrays(lwir, qa)
    lst_da = xr.DataArray(
        lst_arr,
        coords={"y": ds.coords["y"], "x": ds.coords["x"]},
        dims=("y", "x"),
        name="lst_c",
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
    return LstResult(lst_c=lst_da, image_dates=dates, cloud_percent=mean_cloud)

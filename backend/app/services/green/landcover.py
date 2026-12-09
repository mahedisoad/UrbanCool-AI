import odc.stac
import xarray as xr

from app.services.green.stac import search_stac_items

WORLDCOVER_COLLECTION = "esa-worldcover"

WORLDCOVER_CLASSES: dict[int, str] = {
    10: "tree",
    20: "shrub",
    30: "grass",
    40: "crop",
    50: "built_up",
    60: "bare",
    80: "water",
    90: "wetland",
    95: "mangrove",
}


def load_worldcover(
    bbox_4326: tuple[float, float, float, float],
    utm_epsg: str,
    resolution: int = 20,
) -> xr.DataArray | None:
    """Load ESA WorldCover map asset for the bounding box in UTM."""
    items = search_stac_items(
        WORLDCOVER_COLLECTION,
        bbox_4326,
        limit=4,
    )
    if not items:
        return None

    # Use most recent WorldCover version if multiple exist (e.g., 2021 over 2020)
    items_sorted = sorted(
        items,
        key=lambda it: it.properties.get("esa_worldcover:product_version", "0"),
        reverse=True,
    )
    latest_version = items_sorted[0].properties.get("esa_worldcover:product_version")
    selected = [
        it
        for it in items_sorted
        if it.properties.get("esa_worldcover:product_version") == latest_version
    ]

    ds = odc.stac.load(
        selected,
        bands=["map"],
        bbox=bbox_4326,
        crs=utm_epsg,
        resolution=resolution,
        resampling="nearest",
        chunks={"x": 512, "y": 512},
    )
    # Take first time slice if multiple
    da = ds["map"]
    if "time" in da.dims:
        da = da.isel(time=0)
    return da.compute()

from datetime import UTC, datetime, timedelta

import planetary_computer
import pystac_client
from pyproj import Transformer

STAC_URL = "https://planetarycomputer.microsoft.com/api/stac/v1"


def utm_epsg_from_lon_lat(lat: float, lon: float) -> str:
    """Return the local UTM zone EPSG code for metric gridding."""
    zone = int((lon + 180.0) // 6.0) + 1
    zone = max(1, min(60, zone))
    prefix = "326" if lat >= 0 else "327"
    return f"EPSG:{prefix}{zone:02d}"


def bbox_from_center(
    lat: float, lon: float, size_km: float
) -> tuple[tuple[float, float, float, float], tuple[float, float, float, float], str]:
    """Return (bbox_4326, bbox_utm, utm_epsg) for a square area centered at lat/lon."""
    utm_epsg = utm_epsg_from_lon_lat(lat, lon)
    to_utm = Transformer.from_crs("EPSG:4326", utm_epsg, always_xy=True)
    to_4326 = Transformer.from_crs(utm_epsg, "EPSG:4326", always_xy=True)

    cx, cy = to_utm.transform(lon, lat)
    half_m = (size_km * 1000.0) / 2.0
    minx, miny, maxx, maxy = cx - half_m, cy - half_m, cx + half_m, cy + half_m

    min_lon, min_lat = to_4326.transform(minx, miny)
    max_lon, max_lat = to_4326.transform(maxx, maxy)
    return (min_lon, min_lat, max_lon, max_lat), (minx, miny, maxx, maxy), utm_epsg


def open_stac_client() -> pystac_client.Client:
    """Open Planetary Computer STAC client with SAS token signing."""
    return pystac_client.Client.open(
        STAC_URL,
        modifier=planetary_computer.sign_inplace,
    )


def date_window_str(days_back: int, reference_date: datetime | None = None) -> str:
    """Return ISO date range string 'YYYY-MM-DD/YYYY-MM-DD' for STAC search."""
    end = reference_date or datetime.now(UTC)
    start = end - timedelta(days=days_back)
    return f"{start.strftime('%Y-%m-%d')}/{end.strftime('%Y-%m-%d')}"


def search_stac_items(
    collection: str,
    bbox_4326: tuple[float, float, float, float],
    datetime_range: str | None = None,
    query: dict | None = None,
    limit: int = 20,
) -> list:
    """Search Planetary Computer STAC items."""
    catalog = open_stac_client()
    kwargs: dict = {
        "collections": [collection],
        "bbox": list(bbox_4326),
        "limit": limit,
    }
    if datetime_range:
        kwargs["datetime"] = datetime_range
    if query:
        kwargs["query"] = query
    search = catalog.search(**kwargs)
    return list(search.items())

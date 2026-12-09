import asyncio
from pathlib import Path
from unittest.mock import patch

import httpx
import numpy as np
import xarray as xr

from app.config import settings
from app.main import app
from app.services.green.lst import LstResult
from app.services.green.ndvi import NdviResult
from app.services.green.stac import bbox_from_center


async def test_green_analyze_rejects_oversized_area() -> None:
    async with httpx.AsyncClient(
        transport=httpx.ASGITransport(app=app), base_url="http://test"
    ) as client:
        resp = await client.post(
            "/api/green/analyze",
            json={"lat": 23.85, "lon": 90.26, "size_km": 5.0},
        )
        assert resp.status_code == 422


async def test_green_pipeline_lifecycle_cache_and_export(tmp_path: Path) -> None:
    _, bbox_utm, _ = bbox_from_center(23.85, 90.26, 0.5)
    minx, miny, maxx, maxy = bbox_utm
    xs = np.linspace(minx + 10, maxx - 10, 10)
    ys = np.linspace(miny + 10, maxy - 10, 10)

    fake_ndvi = NdviResult(
        ndvi=xr.DataArray(
            np.full((10, 10), 0.35, dtype=np.float32),
            coords={"y": ys, "x": xs},
            dims=("y", "x"),
        ),
        image_dates=["2026-11-20"],
        cloud_percent=12.5,
        valid_pixel_percent=95.0,
    )
    fake_lst = LstResult(
        lst_c=xr.DataArray(
            np.full((10, 10), 31.2, dtype=np.float32),
            coords={"y": ys, "x": xs},
            dims=("y", "x"),
        ),
        image_dates=["2026-11-18"],
        cloud_percent=5.0,
    )
    fake_wc = xr.DataArray(
        np.full((10, 10), 30, dtype=np.uint8),
        coords={"y": ys, "x": xs},
        dims=("y", "x"),
    )

    with (
        patch.object(settings, "cache_dir", str(tmp_path)),
        patch(
            "app.services.green.pipeline.load_sentinel2_ndvi", return_value=fake_ndvi
        ),
        patch("app.services.green.pipeline.load_landsat_lst", return_value=fake_lst),
        patch("app.services.green.pipeline.load_worldcover", return_value=fake_wc),
    ):
        async with httpx.AsyncClient(
            transport=httpx.ASGITransport(app=app), base_url="http://test"
        ) as client:
            r1 = await client.post(
                "/api/green/analyze",
                json={"lat": 23.85, "lon": 90.26, "size_km": 0.5},
            )
            assert r1.status_code == 200
            job_id = r1.json()["job_id"]

            st = {}
            for _ in range(100):
                st = (await client.get(f"/api/green/status/{job_id}")).json()
                if st["state"] in ("done", "error"):
                    break
                await asyncio.sleep(0.05)
            assert st["state"] == "done"

            res = await client.get(f"/api/green/result/{job_id}")
            assert res.status_code == 200
            body = res.json()
            assert body["type"] == "FeatureCollection"
            assert body["meta"]["cached"] is False
            assert body["meta"]["image_dates"]["sentinel2_ndvi"] == ["2026-11-20"]

            csv_resp = await client.get(f"/api/green/export/{job_id}?format=csv")
            assert csv_resp.status_code == 200
            assert "cell_id,center_lat,center_lon" in csv_resp.text

            geo_resp = await client.get(f"/api/green/export/{job_id}?format=geojson")
            assert geo_resp.status_code == 200

            # Second call hits disk cache immediately
            r2 = await client.post(
                "/api/green/analyze",
                json={"lat": 23.85, "lon": 90.26, "size_km": 0.5},
            )
            job_id_2 = r2.json()["job_id"]
            res2 = await client.get(f"/api/green/result/{job_id_2}")
            assert res2.status_code == 200
            assert res2.json()["meta"]["cached"] is True

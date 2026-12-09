import asyncio
import csv
import io
import json
import logging
import time
import uuid
from dataclasses import dataclass, field
from datetime import UTC, datetime
from pathlib import Path

from app.config import settings
from app.services.green.grid import build_grid_features
from app.services.green.landcover import load_worldcover
from app.services.green.lst import load_landsat_lst
from app.services.green.ndvi import load_sentinel2_ndvi
from app.services.green.scoring import (
    METHOD_VERSION,
    WEIGHT_BUILT,
    WEIGHT_LST,
    WEIGHT_NDVI,
)
from app.services.green.stac import bbox_from_center

logger = logging.getLogger(__name__)

CACHE_TTL_SECONDS = 7 * 24 * 3600
PIPELINE_TIMEOUT_SECONDS = 120.0


@dataclass
class GreenJob:
    """In-memory state for a Make Green analysis job."""

    job_id: str
    state: str = "queued"  # queued | running | done | error
    step: str = "queued"
    progress: int = 0
    error: str | None = None
    result: dict | None = None
    created_at: float = field(default_factory=time.time)


_jobs: dict[str, GreenJob] = {}


def _cache_path(lat: float, lon: float, size_km: float) -> Path:
    month = datetime.now(UTC).strftime("%Y-%m")
    key = f"{round(lat, 3)}_{round(lon, 3)}_{round(size_km, 1)}_{month}.json"
    cache_dir = Path(settings.cache_dir) / "green"
    cache_dir.mkdir(parents=True, exist_ok=True)
    return cache_dir / key


def _read_disk_cache(lat: float, lon: float, size_km: float) -> dict | None:
    path = _cache_path(lat, lon, size_km)
    if not path.exists():
        return None
    age = time.time() - path.stat().st_mtime
    if age > CACHE_TTL_SECONDS:
        return None
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
        data["meta"]["cached"] = True
        return data
    except (OSError, json.JSONDecodeError):
        return None


def _write_disk_cache(lat: float, lon: float, size_km: float, payload: dict) -> None:
    path = _cache_path(lat, lon, size_km)
    path.write_text(json.dumps(payload), encoding="utf-8")


def _run_sync_pipeline(job: GreenJob, lat: float, lon: float, size_km: float) -> dict:
    t0 = time.perf_counter()
    timings: dict[str, float] = {}

    job.step = "finding_images"
    job.progress = 10
    bbox_4326, bbox_utm, utm_epsg = bbox_from_center(lat, lon, size_km)

    job.step = "ndvi"
    job.progress = 25
    t_ndvi = time.perf_counter()
    ndvi_res = load_sentinel2_ndvi(bbox_4326, utm_epsg, resolution=20)
    timings["ndvi_s"] = round(time.perf_counter() - t_ndvi, 2)

    job.step = "temperature"
    job.progress = 55
    t_lst = time.perf_counter()
    lst_res = load_landsat_lst(bbox_4326, utm_epsg, resolution=100)
    timings["lst_s"] = round(time.perf_counter() - t_lst, 2)

    job.step = "land_cover"
    job.progress = 75
    t_wc = time.perf_counter()
    wc_da = load_worldcover(bbox_4326, utm_epsg, resolution=20)
    timings["landcover_s"] = round(time.perf_counter() - t_wc, 2)

    job.step = "scoring"
    job.progress = 90
    t_score = time.perf_counter()
    features, summary = build_grid_features(
        bbox_utm=bbox_utm,
        utm_epsg=utm_epsg,
        ndvi_da=ndvi_res.ndvi,
        lst_da=lst_res.lst_c,
        wc_da=wc_da,
    )
    timings["scoring_s"] = round(time.perf_counter() - t_score, 2)
    timings["total_s"] = round(time.perf_counter() - t0, 2)

    logger.info(
        "Make Green completed for (%.3f, %.3f) %.1fkm in %.2fs (ndvi=%.2fs, lst=%.2fs, lc=%.2fs)",
        lat,
        lon,
        size_km,
        timings["total_s"],
        timings["ndvi_s"],
        timings["lst_s"],
        timings["landcover_s"],
    )

    result = {
        "type": "FeatureCollection",
        "features": features,
        "meta": {
            "center": {"lat": lat, "lon": lon},
            "size_km": size_km,
            "utm_epsg": utm_epsg,
            "generated_at": datetime.now(UTC).isoformat(),
            "cached": False,
            "image_dates": {
                "sentinel2_ndvi": ndvi_res.image_dates,
                "landsat_lst": lst_res.image_dates,
            },
            "cloud_percent": {
                "sentinel2_ndvi": ndvi_res.cloud_percent,
                "landsat_lst": lst_res.cloud_percent,
            },
            "valid_pixel_percent": {
                "sentinel2_ndvi": ndvi_res.valid_pixel_percent,
            },
            "summary": summary,
            "resolution_notes": (
                "Sentinel-2 NDVI at 20 m, ESA WorldCover at 20 m, "
                "Landsat C2 L2 thermal LST native ~100 m; aggregated to 100 m cells."
            ),
            "weights": {
                "ndvi": WEIGHT_NDVI,
                "lst": WEIGHT_LST,
                "built_up": WEIGHT_BUILT,
            },
            "method_version": METHOD_VERSION,
            "timings_s": timings,
            "source": "Microsoft Planetary Computer STAC",
            "type": "satellite_derived",
        },
    }
    return result


async def _execute_job(job: GreenJob, lat: float, lon: float, size_km: float) -> None:
    job.state = "running"
    try:
        result = await asyncio.wait_for(
            asyncio.to_thread(_run_sync_pipeline, job, lat, lon, size_km),
            timeout=PIPELINE_TIMEOUT_SECONDS,
        )
        _write_disk_cache(lat, lon, size_km, result)
        job.result = result
        job.step = "done"
        job.progress = 100
        job.state = "done"
    except TimeoutError:
        job.state = "error"
        job.step = "error"
        job.error = f"Analysis timed out after {int(PIPELINE_TIMEOUT_SECONDS)} seconds."
    except Exception as exc:
        logger.exception("Make Green job %s failed", job.job_id)
        job.state = "error"
        job.step = "error"
        job.error = str(exc)


async def start_analysis_job(lat: float, lon: float, size_km: float) -> str:
    """Start an analysis job or immediately populate from disk cache."""
    job_id = uuid.uuid4().hex[:12]
    cached = _read_disk_cache(lat, lon, size_km)
    if cached is not None:
        _jobs[job_id] = GreenJob(
            job_id=job_id,
            state="done",
            step="done",
            progress=100,
            result=cached,
        )
        return job_id

    job = GreenJob(job_id=job_id, state="queued", step="finding_images", progress=5)
    _jobs[job_id] = job
    asyncio.create_task(_execute_job(job, lat, lon, size_km))
    return job_id


def get_job(job_id: str) -> GreenJob | None:
    return _jobs.get(job_id)


def export_result_csv(result: dict) -> str:
    """Serialize GeoJSON grid features into CSV format."""
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(
        [
            "cell_id",
            "center_lat",
            "center_lon",
            "mean_ndvi",
            "mean_lst_c",
            "green_class",
            "priority_score",
            "recommendation",
            "tree_share",
            "grass_share",
            "built_up_share",
            "water_share",
            "bare_share",
            "crop_share",
        ]
    )
    for feat in result.get("features", []):
        p = feat.get("properties", {})
        lc = p.get("land_cover", {})
        writer.writerow(
            [
                p.get("cell_id"),
                p.get("center_lat"),
                p.get("center_lon"),
                p.get("mean_ndvi"),
                p.get("mean_lst_c"),
                p.get("green_class"),
                p.get("priority_score"),
                p.get("recommendation"),
                lc.get("tree"),
                lc.get("grass"),
                lc.get("built_up"),
                lc.get("water"),
                lc.get("bare"),
                lc.get("crop"),
            ]
        )
    return buf.getvalue()

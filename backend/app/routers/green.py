import json
from typing import Literal

from fastapi import APIRouter, HTTPException, Query, Request
from fastapi.responses import Response
from pydantic import BaseModel, Field

from app.limiter import limiter
from app.services.green.pipeline import (
    export_result_csv,
    get_job,
    start_analysis_job,
)

router = APIRouter(prefix="/api/green", tags=["green"])


class AnalyzeRequest(BaseModel):
    lat: float = Field(..., ge=-90, le=90)
    lon: float = Field(..., ge=-180, le=180)
    size_km: float = Field(default=2.0, gt=0.2, le=4.0)


class AnalyzeResponse(BaseModel):
    job_id: str


class JobStatusResponse(BaseModel):
    job_id: str
    state: str
    step: str
    progress: int
    error: str | None = None


@router.post("/analyze", response_model=AnalyzeResponse)
@limiter.limit("10/minute")
async def analyze(request: Request, req: AnalyzeRequest) -> AnalyzeResponse:
    """Start a Make Green analysis job (max 4 km side)."""
    job_id = await start_analysis_job(req.lat, req.lon, req.size_km)
    return AnalyzeResponse(job_id=job_id)


@router.get("/status/{job_id}", response_model=JobStatusResponse)
async def status(job_id: str) -> JobStatusResponse:
    """Return current progress of a Make Green job."""
    job = get_job(job_id)
    if job is None:
        raise HTTPException(status_code=404, detail="Job not found")
    return JobStatusResponse(
        job_id=job.job_id,
        state=job.state,
        step=job.step,
        progress=job.progress,
        error=job.error,
    )


@router.get("/result/{job_id}")
async def result(job_id: str) -> dict:
    """Return GeoJSON FeatureCollection and metadata for a finished job."""
    job = get_job(job_id)
    if job is None:
        raise HTTPException(status_code=404, detail="Job not found")
    if job.state == "error":
        raise HTTPException(status_code=500, detail=job.error or "Analysis failed")
    if job.state != "done" or job.result is None:
        raise HTTPException(status_code=409, detail="Job is not finished yet")
    return job.result


@router.get("/export/{job_id}")
async def export(
    job_id: str,
    format: Literal["geojson", "csv"] = Query("geojson"),
) -> Response:
    """Export finished Make Green result as downloadable GeoJSON or CSV."""
    job = get_job(job_id)
    if job is None:
        raise HTTPException(status_code=404, detail="Job not found")
    if job.state != "done" or job.result is None:
        raise HTTPException(status_code=409, detail="Job is not finished yet")

    if format == "csv":
        csv_text = export_result_csv(job.result)
        return Response(
            content=csv_text,
            media_type="text/csv",
            headers={"Content-Disposition": f"attachment; filename=urbancool_{job_id}.csv"},
        )

    return Response(
        content=json.dumps(job.result),
        media_type="application/geo+json",
        headers={"Content-Disposition": f"attachment; filename=urbancool_{job_id}.geojson"},
    )

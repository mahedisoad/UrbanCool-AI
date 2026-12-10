from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.routers.alerts import router as alerts_router
from app.routers.cron import router as cron_router
from app.routers.green import router as green_router
from app.routers.monitor import router as monitor_router

app = FastAPI(
    title="UrbanCool AI API",
    version="0.1.0",
    description="Environmental monitoring, urban greening analysis, and alerts.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_origin],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(monitor_router)
app.include_router(green_router)
app.include_router(alerts_router)
app.include_router(cron_router)


@app.get("/api/health")
async def health_check() -> dict[str, str]:
    """Return service health status."""
    return {"status": "ok"}

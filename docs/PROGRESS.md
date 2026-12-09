# UrbanCool AI Progress

## Phase 0: Setup (Done)
- **What was done**:
  - Initialized git repository, `.gitignore`, `README.md`, and copied all 8 specification files into `docs/`.
  - Created Python 3.11.9 venv in `backend/.venv` and FastAPI backend with `/api/health`, config, CORS, `Dockerfile`, `.env.example`, `pyproject.toml`.
  - Scaffolded Vite + React + TypeScript (strict) + Tailwind CSS + React Router + TanStack Query + Vitest frontend showing `backend: ok`.
- **Test results**:
  - `ruff check .` passed; `pytest -v`: 1 passed.
  - `npm run build` passed; `npm test`: 1 passed.
- **Known issues**:
  - Browser subagent could not attach to Chrome (`DevToolsActivePort` not found / remote debugging not enabled on local Chrome).

## Phase 1: Location + Monitor Backend (Done)
- **What was done**:
  - Verified Open-Meteo Forecast, Air Quality, and Geocoding parameter names.
  - Implemented `schemas.py` (`Value`, `MonitorResponse`, etc.), `cache.py`, `geocode.py`, `weather.py`, `air.py`, `heat.py` (NWS Rothfusz), `rules.py`, and `/api/geocode`, `/api/monitor`.
- **Test results**:
  - `ruff check .` passed; `pytest -v`: 21 passed (unit + `respx` HTTP mocks).
  - Live smoke test for Savar and London passed.

## Phase 2: Monitor Frontend (Done)
- **What was done**:
  - Implemented `LocationContext`, `AppShell`, `LocationBar`, `MapPicker`, `MonitorPage`, `SourceBadge`, `AqiGauge`, `ForecastStrip`, `Skeleton`, `ErrorBox`, and placeholder pages.
- **Test results**:
  - `oxlint`: 0 errors; `npm run build`: passed; `npm test`: 7 passed across 3 files.
  - Backend live smoke test for A1 & A2 cities (Savar, London, Nairobi, Tokyo, Sao Paulo, Sydney) passed.

## Phase 3: Make Green Backend (Done)
- **What was done**:
  - Verified Microsoft Planetary Computer STAC collection & asset names (`sentinel-2-l2a`: `B04`, `B08`, `SCL`; `landsat-c2-l2`: `lwir11`, `qa_pixel`; `esa-worldcover`: `map`).
  - Installed Python 3.11 geospatial wheels (`pystac-client`, `planetary-computer`, `odc-stac`, `rioxarray`, `xarray`, `numpy`, `shapely`, `pyproj`, `rasterio`).
  - Implemented `backend/app/services/green/` (`stac.py`, `ndvi.py`, `lst.py`, `landcover.py`, `grid.py`, `scoring.py`, `pipeline.py`) and `backend/app/routers/green.py` (`/api/green/analyze`, `/status/{job_id}`, `/result/{job_id}`, `/export/{job_id}`).
  - Added disk cache in `CACHE_DIR/green` (7-day TTL) and 120s job timeout.
- **Test results**:
  - `ruff check .` passed; `pytest -v`: 27 passed (`test_green_math.py`, `test_green_api.py`, plus all Phase 0/1 tests).
  - Live Planetary Computer STAC smoke test for Savar `(23.85, 90.26)`:
    - 1 km (100 cells): `total_s=60.78s` (cold), NDVI min/mean/max `0.0585 / 0.1756 / 0.3748`, LST min/mean/max `34.69 / 36.57 / 38.58 °C`.
    - 2 km (400 cells): `total_s=45.83s` (`ndvi_s=30.52`, `lst_s=11.78`, `landcover_s=3.26`, `scoring_s=0.27`), NDVI min/mean/max `0.0485 / 0.2168 / 0.5456`, LST min/mean/max `32.31 / 35.7 / 40.23 °C`, Sentinel-2 cloud `10.5%` (14 scenes, `2026-10-12` to `2026-12-06`, 100% valid pixels), Landsat cloud `9.3%` (7 scenes, `2026-09-15` to `2026-12-04`).
    - 2 km cached repeat: `cached=true`, `wall_s=2.04s` (including 2s polling interval).
- **Known issues**:
  - None.
- **Next step**:
  - Phase 4: Make Green frontend (stopped here as requested).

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
  - Verified Microsoft Planetary Computer STAC collection & asset names (`sentinel-2-l2a`, `landsat-c2-l2`, `esa-worldcover`).
  - Installed Python 3.11 geospatial wheels and implemented `backend/app/services/green/` (`stac.py`, `ndvi.py`, `lst.py`, `landcover.py`, `grid.py`, `scoring.py`, `pipeline.py`), `backend/app/routers/green.py`, 7-day disk cache, and 120s timeout.
- **Test results**:
  - `ruff check .` passed; `pytest -v`: 27 passed.
  - Live STAC smoke test for Savar `(23.85, 90.26)` passed (1 km 60.78s, 2 km 45.83s, cached 2.04s).

## Phase 4: Make Green Frontend (Done)
- **What was done**:
  - Added Make Green types (`types/green.ts`), constants/legends (`config/greenConstants.ts`), layer color & sorting helpers (`utils/greenLayers.ts`), and API client methods (`startGreenAnalysis`, `fetchGreenStatus`, `fetchGreenResult`, `getGreenExportUrl`).
  - Built `GreenMap`, `LayerSwitcher` (green class, NDVI, surface temp, priority, land cover), `Legend`, `CellPopup`, `PriorityList` (top 10 + fly-to), `ProgressSteps` (polling `/api/green/status/{job_id}`), `MethodInfoCard` (Sentinel-2 & Landsat dates, cloud %, thermal-span note, `SourceBadge`), and `PlannerPanel` (table + GeoJSON/CSV download).
  - Wired `MakeGreenPage` to `/green` in `App.tsx`, including 1–4 km box selector, General/Planner toggle, disclaimer, and error/retry state.
- **Test results**:
  - `oxlint`: 0 errors (1 Fast Refresh warning on `useLocationContext`).
  - `npm run build` (`tsc -b && vite build`): passed.
  - `npm test` (`vitest run`): 12 passed across 5 files (`greenLayers.test.ts`, `MakeGreenPage.test.tsx`, `format.test.ts`, `App.test.tsx`, `MonitorPage.test.tsx`).
  - Live Savar `(23.85, 90.26)` API & export smoke test passed (`status=done`, `cached=true`, `400` cells, `14` Sentinel-2 dates, `7` Landsat dates, CSV & GeoJSON HTTP 200).
- **Known issues**:
  - Interactive browser visual check not run (Chrome remote debugging not enabled).
- **Next step**:
  - Phase 5: Alerts (stopped here as requested).

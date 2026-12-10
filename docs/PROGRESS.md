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
  - Built `GreenMap`, `LayerSwitcher`, `Legend`, `CellPopup`, `PriorityList`, `ProgressSteps`, `MethodInfoCard`, `PlannerPanel`, and `MakeGreenPage` at `/green`.
- **Test results**:
  - `oxlint`: 0 errors; `npm run build`: passed; `npm test`: 12 passed across 5 files.
  - Live Savar `(23.85, 90.26)` API & export smoke test passed.

## Phase 5: Alerts (Done)
- **What was done**:
  - Added `firestore.rules` (denies all client access) and `.github/workflows/cron.yml` (15-min schedule calling `/api/cron/check` with `X-Cron-Secret`).
  - Backend: `firebase_init.py` (loads `FIREBASE_SERVICE_ACCOUNT_PATH` or `FIREBASE_SERVICE_ACCOUNT_JSON`), `store.py` (Firestore subscriptions, cooldowns, history), `push.py` (FCM), `quakes.py` (USGS feed), `alerts_eval.py` (thresholds + `TEST_MODE` + cooldowns/dedupe), `routers/alerts.py` (`/api/alerts/*`, `/api/quakes`), and `routers/cron.py` (`/api/cron/check`).
  - Frontend: PWA `manifest.webmanifest`, `firebase-messaging-sw.js`, `firebaseMessaging.ts`, `AlertToggleRow.tsx`, `AlertHistory.tsx`, `AlertsPage.tsx` wired to `/alerts`.
- **Test results**:
  - `ruff check .` passed; `pytest -v`: **34 passed** (including `test_alerts_eval.py` with mocked time and `test_alerts_api.py` covering A6 cooldown and USGS filtering).
  - `oxlint`: 0 errors; `npm run build`: passed; `npm test`: **13 passed** across 6 files.
  - Live Firestore round-trip (`subscribe`, `history`, `delete`) and USGS `/api/quakes` smoke test passed.
- **Known issues**:
  - Real FCM push to Chrome on `localhost` could not be triggered autonomously because Chrome remote debugging is not enabled (`DevToolsActivePort` missing); manual browser check steps provided to user.
- **Next step**:
  - Phase 6: Polish and deploy (stopped here as requested).

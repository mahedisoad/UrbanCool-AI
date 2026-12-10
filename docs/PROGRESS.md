# UrbanCool AI Progress

## Phase 0: Setup (Done)
- Repo structure, Python 3.11.9 venv, FastAPI `/api/health`, Vite + React + TS + Tailwind + TanStack Query.

## Phase 1: Location + Monitor Backend (Done)
- Open-Meteo geocoding, weather, air quality, NWS Rothfusz heat index, pure rule engine, `/api/geocode`, `/api/monitor` (21 pytest tests).

## Phase 2: Monitor Frontend (Done)
- `AppShell`, `LocationBar`, `MapPicker`, `MonitorPage`, `SourceBadge`, `AqiGauge`, `ForecastStrip`, mobile-first 360px, loading/error/stale states (7 vitest tests).

## Phase 3: Make Green Backend (Done)
- Microsoft Planetary Computer STAC (Sentinel-2 NDVI, Landsat C2 L2 LST, ESA WorldCover), 100m UTM grid, scoring, disk cache, GeoJSON/CSV export (27 pytest tests; Savar 2km `45.83s`).

## Phase 4: Make Green Frontend (Done)
- `GreenMap`, 5 layers + legends, `CellPopup`, `PriorityList`, `ProgressSteps`, `MethodInfoCard`, `PlannerPanel` (12 vitest tests).

## Phase 5: Alerts (Done)
- `firestore.rules`, `.github/workflows/cron.yml`, FCM push, Firestore store, USGS quakes, `TEST_MODE`, cooldowns/dedupe, `AlertsPage`, PWA manifest & service worker (34 pytest, 13 vitest).

## Phase 6: Polish and Deploy (Done)
- **What was done**:
  - Built `AboutPage.tsx` (`/about`) with data sources, update frequencies, honesty rules, and limitations.
  - Added `slowapi` rate limiting (`60/minute` default, `10/minute` on `/api/green/analyze`), comma-separated `FRONTEND_ORIGIN` CORS support, and global unhandled exception handler.
  - Updated `backend/Dockerfile` for Render Free Web Service (Python 3.11-slim, non-root `user`, writable `/app/cache`, `$PORT` default `10000`).
  - Measured 2 km Savar `(23.85, 90.26)` uncached peak RSS: `125.3 MB` baseline -> `226.6 MB` peak RSS (well under Render's `512 MB` limit; no resolution reduction needed).
  - Updated `.github/workflows/cron.yml` to run every 10 minutes with `/api/health` wake ping and retries.
  - Rewrote `docs/DEPLOY.md` for Render + Vercel + GitHub Actions.
  - Added `frontend/vercel.json` SPA rewrites.
  - Updated `README.md`, `docs/TEST_RESULTS.md`, and `AboutPage.tsx`.
- **Test results**:
  - `ruff check .` passed; `pytest -v`: **34 passed**.
  - `oxlint`: 0 errors; `npm run build`: passed; `npm test`: **14 passed** across 7 files.
  - Live 6-city Monitor + Savar Make Green cached (`140 ms`) + uncached RSS (`226.6 MB` peak) verified.
- **Known issues**:
  - `docker` CLI not installed locally, so `Dockerfile` was not built locally.
  - Browser subagent could not attach to Chrome (`DevToolsActivePort` missing); A5 Android Chrome push requires manual verification after deploying per `docs/DEPLOY.md`.
- **Next step**:
  - Follow `docs/DEPLOY.md` to deploy backend to Render, frontend to Vercel, and configure GitHub Actions secrets.

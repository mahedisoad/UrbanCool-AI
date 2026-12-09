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
  - Implemented `LocationContext` (`localStorage` persistence, GPS once, optional "Follow me" > 2 km).
  - Implemented `AppShell` (responsive top/bottom nav, dark mode toggle), `LocationBar` (Open-Meteo search, GPS, collapsible Leaflet `MapPicker` with OSM attribution).
  - Implemented `MonitorPage` with Hero card, `HeatIndexBadge`, `RecommendationCard`s, 4-card Weather grid, `AqiGauge` + 6 pollutants, 24h `ForecastStrip` (Recharts), `SourceBadge` on every card, "Why no O2/CO2?" tooltip, `Skeleton`, `ErrorBox` with retry, and stale indicator.
  - Added placeholder pages for Make Green, Alerts, and About.
- **Test results**:
  - `oxlint`: 0 errors (1 Fast Refresh warning on `useLocationContext`).
  - `npm run build` (`tsc -b && vite build`): passed.
  - `npm test` (`vitest run`): 7 passed across 3 files (`format.test.ts`, `App.test.tsx`, `MonitorPage.test.tsx` covering A3 error/retry and `Not available` rendering).
  - Backend live smoke test for A1 & A2 cities (Savar, London, Nairobi, Tokyo, Sao Paulo, Sydney): all 6 returned valid weather, AQI, 24h forecast, and recommendations.
- **Known issues**:
  - Live interactive browser inspection via Chrome DevTools subagent could not run because local Chrome remote debugging is not enabled (`DevToolsActivePort` missing).
- **Next step**:
  - Phase 3: Make Green backend (`stac.py`, `ndvi.py`, `lst.py`, `landcover.py`, `grid.py`, `scoring.py`, `/api/green/*`, disk cache, synthetic & Savar tests).

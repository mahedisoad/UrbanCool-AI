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
  - Verified Open-Meteo Forecast, Air Quality, and Geocoding parameter names against official docs.
  - Implemented `backend/app/models/schemas.py` (`Value`, `GeocodeResult`, `HourlyForecastPoint`, `Recommendation`, `MonitorResponse` — excluding O2 and CO2).
  - Implemented `backend/app/services/cache.py` (TTLCache: weather 10m, air 30m, geocode 24h).
  - Implemented `backend/app/services/geocode.py`, `weather.py`, `air.py` (async `httpx`, 10s timeout, User-Agent header).
  - Implemented `backend/app/services/heat.py` (NWS Rothfusz regression with low-temp/humidity note) and `rules.py` (pure rule engine sorted by severity).
  - Implemented `backend/app/routers/monitor.py` (`/api/geocode`, `/api/monitor`) and wired into `main.py`.
- **Test results**:
  - `ruff check .` passed.
  - `pytest -v`: 21 passed (`test_health.py`, `test_heat.py`, `test_rules.py`, `test_monitor.py` with `respx` HTTP mocks covering full payload, missing fields -> `available: false`, upstream timeout fallback, and input validation).
  - Live smoke test against Open-Meteo for Savar `(23.85, 90.26)` (20.8 °C, US AQI 172, 24h forecast) and London `(51.5074, -0.1278)` (11.4 °C, US AQI 56) returned full `MonitorResponse` with sources and timestamps.
- **Known issues**:
  - None.
- **Next step**:
  - Phase 2: Monitor frontend (`AppShell`, `LocationBar`, `MapPicker`, `MonitorPage`, `SourceBadge`, `AqiGauge`, `ForecastStrip`, mobile 360px, loading/error/stale states).

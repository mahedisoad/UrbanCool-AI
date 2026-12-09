# UrbanCool AI Progress

## Phase 0: Setup (Done)
- **What was done**:
  - Initialized git repository and `.gitignore`.
  - Copied all 8 specification files into `docs/`.
  - Created Python 3.11.9 virtual environment in `backend/.venv` and installed FastAPI, Uvicorn, httpx, pydantic-settings, cachetools, slowapi, pytest, pytest-asyncio, respx, ruff.
  - Created FastAPI backend (`backend/app/main.py`, `backend/app/config.py`, `/api/health`, CORS, `Dockerfile`, `.env.example`, `pyproject.toml`).
  - Scaffolded Vite + React + TypeScript (strict) + Tailwind CSS + React Router + TanStack Query + Vitest frontend (`frontend/`), displaying `backend: ok` from `/api/health`.
  - Created `README.md` with local run instructions.
- **Test results**:
  - `ruff check .` passed.
  - `pytest -v`: 1 passed (`test_health_endpoint`).
  - `npm run build` (`tsc -b && vite build`): passed.
  - `npm test` (`vitest run`): 1 passed (`App.test.tsx`).
  - Live servers verified: `http://127.0.0.1:8000/api/health` returned `{"status":"ok"}`, `http://localhost:5173` returned `200`.
- **Known issues**:
  - Browser subagent could not attach to Chrome (`DevToolsActivePort` not found / remote debugging not enabled on local Chrome).
- **Next step**:
  - Phase 1: Location + Monitor backend (`geocode`, `weather`, `air`, `heat`, `cache`, `rules`, `/api/geocode`, `/api/monitor`).

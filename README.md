# UrbanCool AI

A free, worldwide web app that shows real environmental conditions for any location, maps where green cover is low and surface heat is high, and sends environmental alerts.

## Repo Structure
- `frontend/` - Vite + React + TypeScript + Tailwind CSS + React Router + TanStack Query
- `backend/` - Python 3.11 + FastAPI + Uvicorn
- `docs/` - Project brief, requirements, UI spec, architecture, tech stack, tasks, prompts, and rules

## Local Development

### Backend
```powershell
cd backend
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
uvicorn app.main:app --reload --port 8000
```

### Frontend
```powershell
cd frontend
npm install
copy .env.example .env
npm run dev
```

Open `http://localhost:5173` in your browser.

# 06 TASKS (build phases)
Do one phase at a time. Finish, run tests, commit, then stop and report before the next phase.

## Phase 0: Setup
- [ ] Create repo structure from 05_TECH_STACK.
- [ ] Frontend: Vite React TS + Tailwind + Router + TanStack Query running.
- [ ] Backend: FastAPI with /api/health, config, CORS, requirements.txt, Dockerfile.
- [ ] .env.example files, README with run steps.
Done when: both run locally and frontend shows "backend: ok".

## Phase 1: Location + Monitor backend
- [ ] services: geocode, weather, air, heat, cache.
- [ ] /api/geocode, /api/monitor with Value objects.
- [ ] Rule engine with unit tests (each rule has a test).
- [ ] Tests mock external APIs with respx.
Done when: curl for Savar and London returns full MonitorResponse with sources and times; missing fields return available false.

## Phase 2: Monitor frontend
- [ ] AppShell, nav, LocationBar (search, GPS, map click), saved location.
- [ ] Monitor screen per 03_UI_SPEC: hero, advice, grid, AQI, forecast, SourceBadge on every card.
- [ ] Loading, error, stale states.
Done when: A1 and A2 acceptance tests pass in the browser, mobile width 360 px looks right.

## Phase 3: Make Green backend
- [ ] STAC search helpers; Sentinel-2 NDVI; Landsat LST; WorldCover shares.
- [ ] Grid, scoring, recommendations, GeoJSON output, meta.
- [ ] Job runner, status endpoint, cache, export.
- [ ] Test with a small area first (1 km), then 2 km Savar. Log timings.
Done when: /api/green/result returns valid GeoJSON for Savar with image dates; second call served from cache.

## Phase 4: Make Green frontend
- [ ] GreenMap with layers, legend, cell popup, priority list, progress steps.
- [ ] General and Planner modes, GeoJSON/CSV download.
- [ ] Disclaimers and method info card.
Done when: A4 passes visually and layers switch correctly.

## Phase 5: Alerts
- [ ] Firebase project config, service worker, token flow, subscribe endpoint.
- [ ] Firestore store, prefs, history, delete data.
- [ ] Cron evaluation: rain, storm, heatwave, extreme heat, air, cloudy, quake with dedupe and cooldown.
- [ ] USGS quake endpoint.
- [ ] GitHub Actions workflow calling /api/cron/check every 15 min.
- [ ] Alerts screen.
Done when: A5 and A6 pass (use a TEST_MODE env to lower thresholds).

## Phase 6: Polish and deploy
- [ ] About page with sources and limitations.
- [ ] Error handling pass, rate limit, input validation.
- [ ] README with screenshots, architecture, limitations.
- [ ] Deploy backend (HF Space) and frontend (Vercel); set CORS and env.
- [ ] Test 5 cities and Savar Make Green; record timings and results in docs/TEST_RESULTS.md.
- [ ] Optional: Gemini wording.
Done when: public URL works end to end on a phone.

## Later (not now)
Native app with background geofencing, local sensor data, NDVI time series, Bangla UI.

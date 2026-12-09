# 07 PROMPTS (paste into Antigravity one at a time)

Before Prompt 0: put the 8 files in the repo under `docs/`.

## Prompt 0: Setup
```
Read all files in /docs (01_PROJECT_BRIEF to 08_RULES) carefully. Follow 08_RULES strictly.
Do Phase 0 from 06_TASKS.md only. Create the repo structure from 05_TECH_STACK.md: Vite React TypeScript Tailwind frontend with React Router and TanStack Query, and a FastAPI backend with /api/health, config, CORS, requirements.txt and Dockerfile. Add .env.example files and a README with run steps. Show a small "backend: ok" status in the frontend. When done, list what you created and how to run it, then stop.
```

## Prompt 1: Monitor backend
```
Do Phase 1 from 06_TASKS.md. Implement services (geocode, weather, air, heat, cache), the rule engine, and endpoints /api/geocode and /api/monitor exactly as in 04_ARCHITECTURE.md. Every value must use the Value object with source, type, unit, observed_at, available. Do not include oxygen or CO2. Verify Open-Meteo parameter names against the official docs before coding. Write pytest tests with mocked HTTP (respx), one test per rule. Run the tests and show results. Then give me curl commands to test Savar (23.85, 90.26) and London.
```

## Prompt 2: Monitor frontend
```
Do Phase 2 from 06_TASKS.md using 03_UI_SPEC.md. Build AppShell, LocationBar (Open-Meteo search, optional GPS, map click), saved location in localStorage, and the full Monitor screen with SourceBadge on every card, AQI gauge, advice cards, forecast strip, and loading/error/stale states. Mobile first at 360 px. Do not build other tabs beyond placeholders. Run the app, check Savar and two other cities, fix issues, then summarize.
```

## Prompt 3: Make Green backend
```
Do Phase 3 from 06_TASKS.md following the Make Green pipeline in 04_ARCHITECTURE.md. Use Microsoft Planetary Computer STAC (Sentinel-2 L2A for NDVI, Landsat C2 L2 lwir11 for LST, ESA WorldCover). Build the grid, scoring and recommendations, GeoJSON output with meta (image dates, cloud percent, valid pixel percent), job runner with status endpoint, and disk cache. Check the collection and asset names in the official STAC catalog before coding. Start by testing with a 1 km area, log timings and memory, then 2 km for Savar. If something is too slow for a free CPU, reduce resolution and tell me. Add tests for the math (NDVI, LST conversion, scoring, classes) with small synthetic arrays. Do not touch the frontend.
```

## Prompt 4: Make Green frontend
```
Do Phase 4 from 06_TASKS.md using 03_UI_SPEC.md. Build GreenMap with layer switcher (green class, NDVI, surface temperature, priority, land cover), legend, cell popup, top 10 priority list, progress steps polling /api/green/status, General and Planner modes, and GeoJSON/CSV download. Show image dates, cloud info and the disclaimer. Test with Savar and fix issues.
```

## Prompt 5: Alerts
```
Do Phase 5 from 06_TASKS.md. Implement Firebase Cloud Messaging web push (service worker, token flow), Firestore subscription store, prefs, history, delete-my-data, USGS quake endpoint, and /api/cron/check with thresholds, cooldowns and deduplication from 02_REQUIREMENTS.md. Add TEST_MODE to lower thresholds. Add the GitHub Actions workflow that calls /api/cron/check every 15 minutes with X-Cron-Secret. Build the Alerts screen. Give me step-by-step instructions for the Firebase setup that I must do manually (project, web app config, VAPID key, service account) and tell me exactly which env vars to fill. Earthquake text must say it is an event notification, not early warning.
```

## Prompt 6: Polish and deploy
```
Do Phase 6 from 06_TASKS.md. Add the About page, validation, rate limiting, error handling pass, README with architecture and limitations, and docs/TEST_RESULTS.md template. Prepare Dockerfile for Hugging Face Spaces and a Vercel config for the frontend. Give me deploy steps for both and a final checklist against the acceptance tests in 02_REQUIREMENTS.md.
```

## Fix prompt template
```
Bug: <what happens>. Expected: <what should happen>. Steps: <steps>. Error/log: <paste>. Fix the root cause, keep changes minimal, add or update a test, and summarize the change in 3 lines.
```

## Review prompt (before each commit)
```
Review the changes against 08_RULES.md and 01_PROJECT_BRIEF honesty rules. List any place where a value could be shown without source/time/type, any hardcoded secret, any claim the app cannot support. Fix them.
```

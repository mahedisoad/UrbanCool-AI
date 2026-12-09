# 05 TECH STACK (all free)

## Frontend
- Vite + React + TypeScript
- Tailwind CSS
- React Router, TanStack Query (fetching/caching)
- Leaflet + react-leaflet with OpenStreetMap tiles (no Google Maps: it needs billing)
- Recharts (forecast strip)
- Firebase JS SDK (messaging only) + service worker `firebase-messaging-sw.js`
- PWA manifest so iPhone users can add to Home Screen
- Host: Vercel free tier

## Backend
- Python 3.11, FastAPI, Uvicorn, httpx (async), pydantic v2
- Geospatial: pystac-client, planetary-computer, odc-stac (or stackstac), rioxarray, xarray, numpy, shapely, pyproj, geojson
- cachetools (TTL), slowapi (rate limit), firebase-admin
- Optional: google-genai (Gemini free tier) for wording
- Host: Hugging Face Space (Docker, free CPU). It sleeps when idle; first request may be slow. Mention in README.

## Data and services
| Need | Service | Key needed |
|---|---|---|
| Weather and forecast | Open-Meteo | No (non-commercial use) |
| Air quality | Open-Meteo air quality | No |
| Geocoding | Open-Meteo geocoding | No |
| Satellite NDVI, LST, land cover | Microsoft Planetary Computer STAC | No for read (SAS signing via library) |
| Earthquakes | USGS GeoJSON feed | No |
| Push | Firebase Cloud Messaging | Firebase project (free Spark) |
| Subscriptions store | Firestore (Spark plan) | Firebase project |
| Wording (optional) | Gemini API free tier | Free key from Google AI Studio |
| Cron | GitHub Actions schedule | No |
| Map tiles | OpenStreetMap standard tiles | No (follow tile usage policy, keep attribution) |

## Environment variables
Backend: FRONTEND_ORIGIN, CRON_SECRET, FIREBASE_SERVICE_ACCOUNT_JSON (as secret), GEMINI_API_KEY (optional), CACHE_DIR.
Frontend: VITE_API_BASE_URL, VITE_FIREBASE_API_KEY, VITE_FIREBASE_AUTH_DOMAIN, VITE_FIREBASE_PROJECT_ID, VITE_FIREBASE_MESSAGING_SENDER_ID, VITE_FIREBASE_APP_ID, VITE_FIREBASE_VAPID_KEY. (Firebase web config values are public by design; the service account JSON is not.)

## Repo layout
```
urbancool-ai/
  frontend/
  backend/
  .github/workflows/cron.yml
  docs/            (these 8 context files)
  README.md
```

## Tooling
- Frontend: eslint, prettier, vitest
- Backend: ruff, pytest, pytest-asyncio, respx (mock httpx)
- Git: private GitHub repo named urbancool-ai, commit per task

## Known limits to document in README
- LST is surface temperature, not air temperature; resolution about 100 m.
- Sentinel-2 is cloud-limited in monsoon season.
- Air quality outside dense station networks is modeled.
- Web push cannot track background location; zone-entry alerts only check the saved location on each cron run.
- No real earthquake early warning for most countries.
- Free hosting sleeps when idle.

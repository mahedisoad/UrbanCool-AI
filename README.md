# UrbanCool AI

A free, worldwide web app that shows real environmental conditions for any location, maps where green cover is low and surface heat is high, and sends weather, air quality, and earthquake alerts.

## Architecture
```text
[React PWA (Vercel)] --HTTPS--> [FastAPI Backend (Render Free Docker)]
        |                              |-- Open-Meteo (weather, air quality, geocoding)
        |                              |-- USGS Earthquake Hazards GeoJSON feed
        |                              |-- Microsoft Planetary Computer STAC (Sentinel-2, Landsat, WorldCover)
        |                              |-- Firestore (subscriptions & alert history) + FCM (web push)
[GitHub Actions cron (10 min)] --POST /api/cron/check (X-Cron-Secret)--> Backend
```

## Screenshots
- **Monitor (Desktop & Mobile 360px)**: `<!-- TODO: add docs/screenshots/monitor.png -->`
- **Make Green (Priority Map & Planner)**: `<!-- TODO: add docs/screenshots/make-green.png -->`
- **Alerts & History**: `<!-- TODO: add docs/screenshots/alerts.png -->`

## Known Limitations
- **Surface vs. Air Temperature**: Landsat `lwir11` Land Surface Temperature (LST, ~100 m) measures surface heat, not air temperature.
- **Cloud Cover**: Sentinel-2 optical NDVI can be cloud-limited during monsoon months.
- **Modeled Air Quality**: Outside dense monitoring networks, Open-Meteo air quality comes from Copernicus CAMS atmospheric models.
- **No O₂ / Local CO₂**: Excluded because there is no reliable free real-time global feed.
- **Earthquake Notifications**: Relays USGS event feed (`M >= 4.5`) as an event notification, never early warning or prediction.
- **Tree Cooling**: Make Green identifies priority zones but never promises a specific temperature drop.
- **Web Push & Free Hosting**: Web push checks your saved location every 10 minutes (no background GPS geofencing). Free Render web services sleep after 15 minutes of inactivity, so the first request after sleep may take 30–60 seconds.

## Local Development

### Backend (Python 3.11)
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

Open `http://localhost:5173`. See [docs/DEPLOY.md](docs/DEPLOY.md) for deployment instructions.

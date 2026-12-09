# 04 ARCHITECTURE

## Overview
```
[React PWA (Vercel)] --HTTPS--> [FastAPI backend (Hugging Face Space, Docker)]
        |                              |-- Open-Meteo (weather, air, geocoding)
        |                              |-- USGS earthquake feed
        |                              |-- Microsoft Planetary Computer STAC (Sentinel-2, Landsat, WorldCover)
        |                              |-- Gemini free API (optional wording)
        |                              |-- Firestore (subscriptions, alert log) + FCM (push)
[GitHub Actions cron every 15 min] --POST /api/cron/check (secret header)--> backend
```
Frontend never calls paid or keyed services. Frontend calls only the backend (plus OSM tiles and Firebase messaging SDK).

## Backend structure
```
backend/app/
  main.py            FastAPI app, CORS, routers
  config.py          env settings
  routers/ monitor.py green.py alerts.py cron.py
  services/ weather.py air.py geocode.py quakes.py
            heat.py rules.py llm.py
            green/ stac.py ndvi.py lst.py landcover.py grid.py scoring.py
            push.py store.py cache.py
  models/ schemas.py
  tests/
```

## API endpoints
- GET /api/geocode?q=Savar -> [{name, country, lat, lon}]
- GET /api/monitor?lat&lon -> MonitorResponse
- POST /api/green/analyze {lat, lon, size_km} -> {job_id}
- GET /api/green/status/{job_id} -> {state, step, progress, error?}
- GET /api/green/result/{job_id} -> GreenResult (GeoJSON FeatureCollection + meta)
- GET /api/green/export/{job_id}?format=geojson|csv
- POST /api/alerts/subscribe {fcm_token, lat, lon, prefs}
- PUT /api/alerts/prefs, DELETE /api/alerts/subscription
- GET /api/alerts/history?token_id
- POST /api/alerts/test
- GET /api/quakes?lat&lon&radius_km
- POST /api/cron/check (header X-Cron-Secret)
- GET /api/health

### Value object (used everywhere)
```json
{ "value": 34.2, "unit": "C", "source": "Open-Meteo", "type": "forecast_model",
  "observed_at": "2026-12-09T14:00", "available": true }
```
type is one of: measured, forecast_model, modeled, satellite_derived. If unavailable: value null, available false.

## External data calls
- Weather: https://api.open-meteo.com/v1/forecast with current (temperature_2m, relative_humidity_2m, apparent_temperature, weather_code, wind_speed_10m, wind_direction_10m, wind_gusts_10m, cloud_cover) and hourly (temperature_2m, relative_humidity_2m, precipitation_probability, weather_code, uv_index, cloud_cover), timezone=auto.
- Air: https://air-quality-api.open-meteo.com/v1/air-quality with current us_aqi, pm10, pm2_5, carbon_monoxide, nitrogen_dioxide, sulphur_dioxide, ozone. Type = modeled (CAMS).
- Geocode: https://geocoding-api.open-meteo.com/v1/search?name=...&count=5
- Quakes: https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_hour.geojson (and all_day for a fresh start). Filter by haversine distance and magnitude.
- Verify parameter names against current Open-Meteo docs before coding.

## Heat index
Use NWS Rothfusz regression on Fahrenheit values when T >= 26.7 C (80 F) and RH >= 40; otherwise heat index = temperature. Convert back to C. Return category: <32 normal, 32-39 caution, 40-45 danger, 46+ extreme danger (thresholds are configurable constants).

## Rule engine (rules.py)
Pure function: input metrics -> list of Recommendation(id, severity, title, text, trigger_value). Example rules: heat index, UV >= 6, rain prob >= 50, AQI > 100 (mask), AQI > 150 (reduce outdoor), humidity > 80 and temp > 30, strong wind. LLM (llm.py) receives only the rule outputs and rewrites in short friendly text; if it fails use rule text. Never let the LLM add facts.

## Make Green pipeline
Input: center lat/lon, size_km (default 2, max 4). Build bbox. Use a local metric CRS (UTM zone from lon) for the grid.

1. STAC search at https://planetarycomputer.microsoft.com/api/stac/v1 using pystac-client with planetary_computer.sign_inplace.
2. Sentinel-2: collection sentinel-2-l2a, last 60 days, eo:cloud_cover < 40. Load B04 (red), B08 (nir), SCL via stackstac or odc-stac at 20 m resolution. Mask SCL classes: 3 (cloud shadow), 8, 9, 10 (cloud), 11 (snow). Scale reflectance by 0.0001. NDVI = (B08 - B04) / (B08 + B04). Take median over time. If valid pixels < 50% widen window to 120 days.
3. Landsat: collection landsat-c2-l2, platforms landsat-8 and landsat-9, last 90 days, cloud < 30. Asset lwir11 (surface temperature). LST_C = DN * 0.00341802 + 149.0 - 273.15. Mask with qa_pixel (cloud, shadow, dilated cloud). Median over scenes. Resample to the grid. Note native thermal resolution about 100 m.
4. WorldCover: collection esa-worldcover, asset map. Classes: 10 tree, 20 shrub, 30 grass, 40 crop, 50 built-up, 60 bare, 80 water, 90 wetland, 95 mangrove. Compute share per cell.
5. Aggregate to 100 m cells: mean NDVI, mean LST, class shares.
6. Normalize NDVI and LST within the analysis area (min-max after clipping 2nd to 98th percentile).
7. Priority score (0-100) = 100 * (0.50*(1 - ndvi_norm) + 0.35*lst_norm + 0.15*built_share). Exclude water cells (score null).
8. Green class by mean NDVI: >= 0.5 high, 0.3-0.5 moderate, 0.15-0.3 low, < 0.15 little/none.
9. Recommendation per cell:
   - high green: "protect existing green"
   - built_share >= 0.6 and priority >= 60: "green roof candidate"
   - bare or grass share >= 0.3 and priority >= 60: "plant trees"
   - mixed built-up with small open share (0.1-0.3 bare/grass) and priority >= 50: "pocket park candidate"
   - else none.
10. Output GeoJSON (EPSG:4326) with properties per cell plus meta: image dates, cloud percent, valid pixel percent, resolution notes, weights, method version.
11. Cache by (rounded center, size_km, YYYY-MM) in local disk cache with TTL 7 days. Job state in memory (single instance).

Constraints: keep memory low, use lazy loading with dask or windowed reads; limit to 4 km side; time limit 120 s with clear error.

## Alerts pipeline
- Subscribe stores in Firestore: token, lat, lon, prefs, created_at.
- Cron job loops subscriptions, groups by rounded location (0.1 degree) to reuse API calls, evaluates rules, checks cooldown log in Firestore, sends via firebase-admin messaging, writes history.
- Quakes: fetch feed once per cron run, match to users by distance, dedupe by event id.
- Push payload includes title, body, type, deep link to /alerts.
- Remove invalid tokens on send error.

## Caching
In-memory TTL cache: weather 10 min, air 30 min, quakes 5 min, geocode 24 h, green 7 days.

## Security
Secrets in env only. CORS limited to frontend origin. Cron endpoint requires secret. Basic rate limit (slowapi). Validate lat in [-90,90], lon in [-180,180].

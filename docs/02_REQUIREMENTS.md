# 02 REQUIREMENTS

## Functional

### Location (FR-L)
- FR-L1 Optional GPS via browser geolocation; handle denied permission.
- FR-L2 Place search using Open-Meteo geocoding API.
- FR-L3 Pick a point by clicking a Leaflet map (OpenStreetMap tiles).
- FR-L4 Selected location is global app state and saved in localStorage.
- FR-L5 Optional "follow me": watchPosition, refresh data only if user moved more than 2 km.

### Monitor (FR-M)
- FR-M1 Show: temperature, feels-like, humidity, wind speed, wind direction, weather condition, UV index, rain probability, heat index.
- FR-M2 Show: US AQI, PM2.5, PM10, ozone, NO2, SO2, CO.
- FR-M3 Heat index computed in backend from temperature and humidity (Rothfusz regression, with a note for low temperatures).
- FR-M4 Each value has source badge, unit, observation/forecast time, type label.
- FR-M5 Rule engine produces recommendations with severity (info, caution, warning, danger).
- FR-M6 LLM (optional, Gemini free tier) rewrites rule output into friendly text. If LLM fails or no key, show rule text. The LLM must only use facts passed to it.
- FR-M7 24-hour forecast strip (temp, rain probability).

### Make Green (FR-G)
- FR-G1 User selects a point; backend analyzes a square area (default 2 km, max 4 km side).
- FR-G2 Backend computes NDVI from Sentinel-2 L2A (cloud-masked median over last 60 days, widen to 120 days if too few clear pixels).
- FR-G3 Backend computes LST from Landsat Collection 2 Level 2 (latest clear scenes within 90 days, median).
- FR-G4 Backend gets land cover from ESA WorldCover.
- FR-G5 Area is gridded (default 100 m cells). Each cell gets: mean NDVI, mean LST (C), land-cover shares (tree, grass, built-up, water, bare, crop), priority score.
- FR-G6 Green class per cell: high, moderate, low, little/none (NDVI thresholds in 04_ARCHITECTURE).
- FR-G7 Recommendation per cell: plant trees, pocket park, green roof, protect existing green, none.
- FR-G8 Top 10 priority zones ranked list.
- FR-G9 Show image dates used, cloud percentage, and resolution limits.
- FR-G10 Planner view: download GeoJSON and CSV.
- FR-G11 Cache results by rounded bbox and month.

### Alerts (FR-A)
- FR-A1 Enable web push (Firebase Cloud Messaging). Save token with saved location and preferences.
- FR-A2 Alert types with on/off toggle: rain, storm, cloudy, heatwave, extreme heat, unhealthy air, earthquake.
- FR-A3 Scheduled job checks all saved subscriptions every 15 minutes.
- FR-A4 Thresholds: rain probability >= 60% in next 3 h; storm = thunderstorm weather code or gust >= 60 km/h; heatwave = heat index >= 40 C (or apparent max >= 40 C) for 2+ forecast days; extreme heat = heat index >= 46 C; unhealthy air = US AQI >= 151 (option for >= 101); cloudy = cloud cover >= 90% for next 3 h (low priority, off by default).
- FR-A5 Earthquake: USGS feed, magnitude >= 4.5 within 500 km of saved location (user can change radius). Message says it is an event notification.
- FR-A6 Deduplicate: same alert type and location not sent twice within cooldown (rain 6 h, heat 12 h, air 6 h, quake per event id).
- FR-A7 Alert history page (last 50).
- FR-A8 Test notification button.

## Non-functional
- NFR1 Free tiers only. Respect rate limits; cache weather 10 min, air 30 min, quakes 5 min.
- NFR2 Mobile-first responsive, works at 360 px width.
- NFR3 No API keys in frontend code. Secrets in env vars only.
- NFR4 Graceful failure: every external call has timeout (10 s) and fallback message.
- NFR5 Accessibility: color is never the only indicator (also icon + text).
- NFR6 Privacy: location stored only for push subscribers, deletable with one button.

## Acceptance tests
- A1 Savar, Dhaka loads weather + AQI with badges.
- A2 Same for London, Nairobi, Tokyo, Sao Paulo, Sydney.
- A3 Remove network: UI shows errors, no crash, no fake numbers.
- A4 Make Green for Savar returns grid with dates and classes; second call is cached.
- A5 Test push arrives on Android Chrome.
- A6 Set rain threshold low in test mode: alert fires once, not repeatedly.

# 03 UI SPEC

## Style
- Clean, modern, mobile-first. Light and dark mode.
- Palette: teal 600 primary, green 500 accent, slate neutrals. Status colors: good green, moderate yellow, unhealthy-sensitive orange, unhealthy red, very unhealthy purple, hazardous maroon.
- Font: Inter. Rounded cards (xl), soft shadows.
- Never rely on color alone: add icon and label.

## Navigation
Top bar (desktop) / bottom tab bar (mobile): Monitor, Make Green, Alerts, About.
Location bar always visible under the header: search box, "Use GPS" button, current place name, last updated time, refresh button.

## Screen 1: Monitor
1. Location bar + small map (click to choose point).
2. Hero card: big temperature, condition icon, feels-like, heat index level.
3. Advice section: list of recommendation cards (icon, severity chip, 1-2 lines). Top shows the most severe.
4. Weather grid: humidity, wind (speed + direction arrow), UV, rain probability.
5. Air quality card: AQI gauge with category, pollutant rows (PM2.5, PM10, O3, NO2, SO2, CO).
6. 24 h forecast strip (temperature line + rain probability bars).
7. Every card has a footer: `Source: Open-Meteo | Type: Forecast model | Time: 14:00 local`.
8. Info note: "Values are gridded model or forecast data, not a sensor at your exact point."
9. Not shown: oxygen, CO2. A small "Why no O2/CO2?" tooltip explains.

## Screen 2: Make Green
- Left/top: map with selectable analysis box (default 2 km). Button "Analyze this area".
- Layer switcher: Green class (default), NDVI, Surface temperature, Priority, Land cover.
- Legend for active layer. Green class colors: high dark green, moderate light green, low yellow, little/none orange-red.
- Progress state while analyzing (steps: finding images, NDVI, temperature, land cover, scoring) with real status from backend polling.
- Click a cell: popup with NDVI, LST, land cover bars, priority score, recommendation.
- Side panel: Top 10 priority zones (click to fly to cell).
- Info card: image dates, cloud cover, resolution notes, method summary.
- Mode toggle: General | Planner. Planner adds table view and Download GeoJSON/CSV buttons.
- Disclaimer: "Planting trees can help reduce local heat, but exact cooling cannot be guaranteed."

## Screen 3: Alerts
- Enable notifications button (shows status: not enabled, enabled, blocked).
- Saved alert location (uses current selection; "Update location").
- Toggles per alert type with threshold shown (editable for rain, air, quake radius).
- "Send test notification".
- History list: icon, title, time, location.
- "Delete my data" button.
- Notes: "Earthquake alerts are event notifications from USGS, not early warning" and "iPhone needs the site added to Home Screen for web push."

## Screen 4: About
- Data sources list with links, update frequencies, limitations, honesty rules.

## States for every data component
loading skeleton, success, empty, error (with retry), stale (yellow "Data is X minutes old").

## Components list
LocationBar, MapPicker, SourceBadge, StatCard, AqiGauge, HeatIndexBadge, RecommendationCard, ForecastStrip, GreenMap, LayerSwitcher, Legend, CellPopup, PriorityList, ProgressSteps, AlertToggleRow, AlertHistory, ErrorBox, Skeleton.

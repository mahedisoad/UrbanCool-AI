# UrbanCool AI Test Results

Recorded on `2026-12-10` against local Python 3.11.9 backend and React/Vite frontend.

## 1. Automated Test Suites
- **Backend (`pytest -v`)**: `34 passed` (`ruff check .`: 0 errors)
  - Health, Rothfusz heat index, all rule engine cases, Monitor API (`respx` mocks + missing fields -> `available: false`), Make Green math & STAC lifecycle/cache/export, Alerts cooldown/dedupe with mocked `datetime`, `TEST_MODE`, USGS filtering, and cron A6 suppression.
- **Frontend (`vitest run`)**: `14 passed` across 7 files (`oxlint`: 0 errors, `tsc -b && vite build`: passed)
  - `format.test.ts`, `greenLayers.test.ts`, `App.test.tsx`, `MonitorPage.test.tsx`, `MakeGreenPage.test.tsx`, `AlertsPage.test.tsx`, `AboutPage.test.tsx`.

## 2. Monitor Live Smoke Tests (A1 & A2: 6 Cities across 5 Continents)

| City | Coordinates | Temp (°C) | Humidity (%) | US AQI | Local Time | Forecast Hours | Response Time (ms) |
|---|---|---:|---:|---:|---|---:|---:|
| Savar, Dhaka | `23.85, 90.26` | 24.0 | 48 | 186 | `2026-12-10T12:00` | 24 | 3827 |
| London | `51.51, -0.13` | 11.2 | 94 | 27 | `2026-12-10T06:00` | 24 | 3727 |
| Nairobi | `-1.29, 36.82` | 19.5 | 79 | 33 | `2026-12-10T09:00` | 24 | 4011 |
| Tokyo | `35.68, 139.65` | 6.8 | 92 | 56 | `2026-12-10T15:00` | 24 | 3461 |
| Sao Paulo | `-23.55, -46.63` | 20.6 | 91 | 63 | `2026-12-10T03:00` | 24 | 3591 |
| Sydney | `-33.87, 151.21` | 23.3 | 54 | 67 | `2026-12-10T17:00` | 24 | 3716 |

## 3. Make Green Live Smoke Tests (Savar `23.85, 90.26`)
- **1 km × 1 km (100 cells, cold uncached)**:
  - `total_s`: `60.78 s` (`ndvi_s`: `40.83 s`, `lst_s`: `14.53 s`, `landcover_s`: `5.33 s`, `scoring_s`: `0.08 s`)
  - NDVI min/mean/max: `0.0585 / 0.1756 / 0.3748`
  - LST min/mean/max: `34.69 / 36.57 / 38.58 °C`
- **2 km × 2 km (400 cells, uncached)**:
  - `total_s`: `45.83 s` (`ndvi_s`: `30.52 s`, `lst_s`: `11.78 s`, `landcover_s`: `3.26 s`, `scoring_s`: `0.27 s`)
  - Peak RSS memory (measured via Windows `GetProcessMemoryInfo` on an uncached 2 km Savar run, `53.76 s`): baseline `125.3 MB` -> working set `215.2 MB`, **peak RSS `226.6 MB`** (well under Render free tier `512 MB` RAM limit)
  - NDVI min/mean/max: `0.0485 / 0.2168 / 0.5456` (`valid_pixel_percent`: `100.0%`, `cloud_percent`: `10.5%`, 14 Sentinel-2 scenes `2026-10-12` to `2026-12-06`)
  - LST min/mean/max: `32.31 / 35.7 / 40.23 °C` (`cloud_percent`: `9.3%`, 7 Landsat scenes `2026-09-15` to `2026-12-04`)
- **2 km × 2 km (cached repeat)**:
  - `cached`: `true`, end-to-end wall time: `140 ms` (`0.14 s`)

## 4. Alerts & Firestore Tests
- Live Firestore Admin SDK round-trip (`POST /api/alerts/subscribe`, `GET /api/alerts/history`, `DELETE /api/alerts/subscription`): passed.
- Live USGS earthquake feed (`GET /api/quakes?lat=23.85&lon=90.26&radius_km=500`): HTTP 200.
- Cooldown & dedupe unit tests (`test_cooldown_with_mocked_time`, `test_cron_sends_once_and_respects_cooldown_a6`): passed.

## 5. Acceptance Tests Checklist (`02_REQUIREMENTS.md`)
- [x] **A1** Savar, Dhaka loads weather + AQI with badges (verified via backend live smoke + frontend `MonitorPage.test.tsx`).
- [x] **A2** Same for London, Nairobi, Tokyo, Sao Paulo, Sydney (all 5 verified live).
- [x] **A3** Remove network: UI shows errors, no crash, no fake numbers (verified in `MonitorPage.test.tsx` & `MakeGreenPage.test.tsx`).
- [x] **A4** Make Green for Savar returns grid with dates and classes; second call is cached (`45.83 s` uncached, `140 ms` cached).
- [ ] **A5** Test push arrives on Android Chrome (requires manual browser/phone verification after deploy per `docs/DEPLOY.md`).
- [x] **A6** Set rain threshold low in test mode: alert fires once, not repeatedly (verified in `test_alerts_eval.py` and `test_alerts_api.py`).

# 01 PROJECT BRIEF: UrbanCool AI

## One line
A free, worldwide web app that shows real environmental conditions for any location, maps where green cover is low and surface heat is high, and sends alerts (rain, storm, heatwave, bad air, earthquake events).

## Problem
- People cannot interpret raw AQI, UV, heat index numbers.
- Neighborhood greenery and heat hot spots exist only in GIS tools.
- Warnings come from many separate sources and are not tied to the person's location.
- Many apps show modeled values as if they were measured.

## Users
- General users (check conditions, get advice, see green map).
- Developers and urban planners (ranked priority zones, GeoJSON export).

## Three modules
1. Monitor: weather + air quality + rule-based advice (AI writes the wording).
2. Make Green: Sentinel-2 NDVI + Landsat LST + ESA WorldCover -> priority zones for trees, pocket parks, green roofs.
3. Alerts: forecast alerts, unhealthy-air alert, heatwave warning, earthquake event notifications, via web push.

## Honesty rules (core of the project)
- Every value shows: source, unit, timestamp, type (measured | forecast | modeled | satellite-derived).
- No O2 reading and no local CO2 reading (no reliable real-time source). Do not fake them.
- No earthquake prediction. Only relay USGS event feed; label it "event notification, not early warning".
- Make Green never promises a specific temperature drop.
- Missing or old data is shown as "Not available" or "Stale", never filled in.

## Constraints
- Everything free: no paid APIs, no credit card services.
- Built by one student using Antigravity with these 8 context files.
- Default demo region: Savar and Dhaka, Bangladesh. Must still work for any coordinates worldwide.

## Out of scope
- Native mobile app, background geofencing, own sensors, camera/computer vision, user accounts with passwords.

## Success criteria
- Monitor works for 5 test cities on 3 continents.
- Make Green returns a map for a 3 km x 3 km area in under 60 seconds (cached repeat under 3 seconds).
- A test push notification reaches a phone browser.
- Every displayed number has a source badge.

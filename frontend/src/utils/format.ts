import { AQI_LEVELS, STALE_MINUTES_THRESHOLD } from '../config/constants'
import type { Value } from '../types/monitor'

export function haversineKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180
  const r = 6371
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2
  return 2 * r * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

export function formatNumericValue(val: Value, decimals = 1): string {
  if (!val.available || val.value === null || typeof val.value !== 'number') {
    return 'Not available'
  }
  const rounded =
    decimals === 0 ? Math.round(val.value).toString() : val.value.toFixed(decimals)
  return val.unit ? `${rounded} ${val.unit}` : rounded
}

export function formatObservedTime(observedAt: string | null): string {
  if (!observedAt) return 'Unknown time'
  const match = observedAt.match(/T(\d{2}:\d{2})/)
  if (match) return `${match[1]} local`
  return observedAt
}

export function getStaleMinutes(fetchedAtIso: string, nowMs = Date.now()): number | null {
  const parsed = Date.parse(fetchedAtIso)
  if (Number.isNaN(parsed)) return null
  const diffMin = Math.floor((nowMs - parsed) / 60000)
  return diffMin >= STALE_MINUTES_THRESHOLD ? diffMin : null
}

export function getAqiMeta(aqi: number | null) {
  if (aqi === null) {
    return {
      label: 'Not available',
      color: 'bg-slate-400',
      text: 'text-slate-600 dark:text-slate-400',
    }
  }
  return AQI_LEVELS.find((lvl) => aqi <= lvl.max) ?? AQI_LEVELS[AQI_LEVELS.length - 1]
}

export function windDirectionLabel(deg: number | null): string {
  if (deg === null) return ''
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']
  return dirs[Math.round(((deg % 360) / 45)) % 8]
}

export function getWmoLabel(code: number | null): string {
  if (code === null) return 'Unknown'
  if (code === 0) return 'Clear sky'
  if (code <= 3) return 'Partly cloudy'
  if (code === 45 || code === 48) return 'Foggy'
  if (code >= 51 && code <= 57) return 'Drizzle'
  if (code >= 61 && code <= 67) return 'Rain'
  if (code >= 71 && code <= 77) return 'Snow'
  if (code >= 80 && code <= 82) return 'Rain showers'
  if (code >= 95) return 'Thunderstorm'
  return 'Cloudy'
}

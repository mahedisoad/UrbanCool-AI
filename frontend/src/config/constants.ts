import type { DataType, SavedLocation, Severity } from '../types/monitor'

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.toString() || 'http://localhost:8000'

export const DEFAULT_LOCATION: SavedLocation = {
  name: 'Savar, Dhaka',
  lat: 23.85,
  lon: 90.26,
}

export const LOCATION_STORAGE_KEY = 'urbancool_location_v1'
export const FOLLOW_ME_MOVE_KM = 2.0
export const STALE_MINUTES_THRESHOLD = 30
export const REQUEST_TIMEOUT_MS = 10000

export const DATA_TYPE_LABELS: Record<DataType, string> = {
  measured: 'Measured',
  forecast_model: 'Forecast model',
  modeled: 'Modeled',
  satellite_derived: 'Satellite derived',
}

export const SEVERITY_STYLES: Record<
  Severity,
  { badge: string; border: string; bg: string; label: string }
> = {
  danger: {
    badge: 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200',
    border: 'border-red-300 dark:border-red-800',
    bg: 'bg-red-50/70 dark:bg-red-950/30',
    label: 'Danger',
  },
  warning: {
    badge: 'bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-200',
    border: 'border-orange-300 dark:border-orange-800',
    bg: 'bg-orange-50/70 dark:bg-orange-950/30',
    label: 'Warning',
  },
  caution: {
    badge: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200',
    border: 'border-amber-300 dark:border-amber-800',
    bg: 'bg-amber-50/70 dark:bg-amber-950/30',
    label: 'Caution',
  },
  info: {
    badge: 'bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-200',
    border: 'border-teal-200 dark:border-teal-800',
    bg: 'bg-teal-50/50 dark:bg-teal-950/20',
    label: 'Info',
  },
}

export const AQI_LEVELS = [
  { max: 50, label: 'Good', color: 'bg-emerald-500', text: 'text-emerald-700 dark:text-emerald-300' },
  { max: 100, label: 'Moderate', color: 'bg-yellow-400', text: 'text-yellow-700 dark:text-yellow-300' },
  {
    max: 150,
    label: 'Unhealthy for Sensitive',
    color: 'bg-orange-500',
    text: 'text-orange-700 dark:text-orange-300',
  },
  { max: 200, label: 'Unhealthy', color: 'bg-red-500', text: 'text-red-700 dark:text-red-300' },
  { max: 300, label: 'Very Unhealthy', color: 'bg-purple-600', text: 'text-purple-700 dark:text-purple-300' },
  { max: Infinity, label: 'Hazardous', color: 'bg-rose-900', text: 'text-rose-800 dark:text-rose-300' },
] as const

export const HEAT_CATEGORY_META: Record<
  string,
  { label: string; className: string }
> = {
  normal: {
    label: 'Normal',
    className: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200',
  },
  caution: {
    label: 'Caution',
    className: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200',
  },
  danger: {
    label: 'Danger',
    className: 'bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-200',
  },
  extreme_danger: {
    label: 'Extreme Danger',
    className: 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200',
  },
}

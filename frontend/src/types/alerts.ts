export interface AlertPrefs {
  rain: boolean
  storm: boolean
  cloudy: boolean
  heatwave: boolean
  extreme_heat: boolean
  unhealthy_air: boolean
  earthquake: boolean
  rain_threshold_pct: number
  aqi_threshold: number
  quake_radius_km: number
}

export const DEFAULT_ALERT_PREFS: AlertPrefs = {
  rain: true,
  storm: true,
  cloudy: false,
  heatwave: true,
  extreme_heat: true,
  unhealthy_air: true,
  earthquake: true,
  rain_threshold_pct: 60,
  aqi_threshold: 151,
  quake_radius_km: 500,
}

export interface AlertHistoryItem {
  id: string
  token_id: string
  type: string
  title: string
  body: string
  location_name: string
  sent_at: string
}

export interface QuakeEvent {
  id: string
  magnitude: number
  place: string
  time_utc: string
  lat: number
  lon: number
  distance_km: number
  url: string | null
  source: string
  type: 'measured'
  note: string
}

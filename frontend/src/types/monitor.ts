export type DataType = 'measured' | 'forecast_model' | 'modeled' | 'satellite_derived'
export type Severity = 'info' | 'caution' | 'warning' | 'danger'

export interface Value {
  value: number | string | null
  unit: string
  source: string
  type: DataType
  observed_at: string | null
  available: boolean
}

export interface GeocodeResult {
  name: string
  country: string | null
  admin1: string | null
  lat: number
  lon: number
}

export interface HourlyForecastPoint {
  time: string
  temperature_c: Value
  rain_probability_pct: Value
  uv_index: Value
  weather_code: Value
}

export interface Recommendation {
  id: string
  severity: Severity
  title: string
  text: string
  trigger_value: string | null
}

export interface MonitorResponse {
  lat: number
  lon: number
  timezone: string | null
  fetched_at: string
  temperature_c: Value
  feels_like_c: Value
  humidity_pct: Value
  wind_speed_kmh: Value
  wind_direction_deg: Value
  wind_gusts_kmh: Value
  weather_code: Value
  cloud_cover_pct: Value
  uv_index: Value
  rain_probability_pct: Value
  heat_index_c: Value
  heat_index_category: Value
  heat_index_note: string | null
  us_aqi: Value
  pm2_5: Value
  pm10: Value
  ozone: Value
  no2: Value
  so2: Value
  co: Value
  hourly_forecast: HourlyForecastPoint[]
  recommendations: Recommendation[]
  warnings: string[]
}

export interface SavedLocation {
  name: string
  lat: number
  lon: number
}

export type GreenLayer =
  | 'green_class'
  | 'ndvi'
  | 'lst'
  | 'priority'
  | 'land_cover'

export type GreenMode = 'general' | 'planner'

export interface LandCoverShares {
  tree: number
  grass: number
  built_up: number
  water: number
  bare: number
  crop: number
}

export interface GreenCellProperties {
  cell_id: string
  center_lat: number
  center_lon: number
  mean_ndvi: number | null
  mean_lst_c: number | null
  green_class: 'high' | 'moderate' | 'low' | 'little_none' | 'unknown'
  priority_score: number | null
  recommendation: string
  land_cover: LandCoverShares
}

export interface GreenCellFeature {
  type: 'Feature'
  geometry: {
    type: 'Polygon'
    coordinates: number[][][]
  }
  properties: GreenCellProperties
}

export interface GreenMeta {
  center: { lat: number; lon: number }
  size_km: number
  utm_epsg: string
  generated_at: string
  cached: boolean
  image_dates: {
    sentinel2_ndvi: string[]
    landsat_lst: string[]
  }
  cloud_percent: {
    sentinel2_ndvi: number | null
    landsat_lst: number | null
  }
  valid_pixel_percent: {
    sentinel2_ndvi: number | null
  }
  summary: {
    cell_count: number
    ndvi_min: number | null
    ndvi_mean: number | null
    ndvi_max: number | null
    lst_min_c: number | null
    lst_mean_c: number | null
    lst_max_c: number | null
  }
  resolution_notes: string
  weights: {
    ndvi: number
    lst: number
    built_up: number
  }
  method_version: string
  timings_s: Record<string, number>
  source: string
  type: 'satellite_derived'
}

export interface GreenResult {
  type: 'FeatureCollection'
  features: GreenCellFeature[]
  meta: GreenMeta
}

export interface GreenJobStatus {
  job_id: string
  state: 'queued' | 'running' | 'done' | 'error'
  step: string
  progress: number
  error: string | null
}

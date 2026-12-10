import type { GreenLayer } from '../types/green'

export const GREEN_SIZE_OPTIONS_KM = [1, 2, 3, 4] as const
export const DEFAULT_GREEN_SIZE_KM = 2

export const GREEN_DISCLAIMER =
  'Planting trees can help reduce local heat, but exact cooling cannot be guaranteed.'

export const THERMAL_SPAN_NOTE =
  'Thermal (Landsat) scenes may span different weeks than Sentinel-2 optical scenes.'

export const GREEN_STEPS = [
  { key: 'finding_images', label: 'Finding satellite images' },
  { key: 'ndvi', label: 'Computing Sentinel-2 NDVI' },
  { key: 'temperature', label: 'Computing Landsat LST' },
  { key: 'land_cover', label: 'Reading ESA WorldCover' },
  { key: 'scoring', label: 'Scoring priority zones' },
] as const

export const LAYER_OPTIONS: { id: GreenLayer; label: string }[] = [
  { id: 'green_class', label: 'Green class' },
  { id: 'ndvi', label: 'NDVI' },
  { id: 'lst', label: 'Surface temp' },
  { id: 'priority', label: 'Priority' },
  { id: 'land_cover', label: 'Land cover' },
]

export interface LegendItem {
  color: string
  label: string
}

export const LAYER_LEGENDS: Record<GreenLayer, { title: string; items: LegendItem[] }> = {
  green_class: {
    title: 'Green cover class (NDVI)',
    items: [
      { color: '#15803d', label: 'High (≥ 0.50)' },
      { color: '#4ade80', label: 'Moderate (0.30 – 0.49)' },
      { color: '#facc15', label: 'Low (0.15 – 0.29)' },
      { color: '#ea580c', label: 'Little / none (< 0.15)' },
      { color: '#94a3b8', label: 'No data' },
    ],
  },
  ndvi: {
    title: 'Vegetation index (NDVI)',
    items: [
      { color: '#14532d', label: 'Dense (≥ 0.50)' },
      { color: '#22c55e', label: 'Healthy (0.30 – 0.49)' },
      { color: '#eab308', label: 'Sparse (0.15 – 0.29)' },
      { color: '#f97316', label: 'Barren / built (< 0.15)' },
      { color: '#64748b', label: 'Water / negative (< 0)' },
    ],
  },
  lst: {
    title: 'Land surface temperature (°C)',
    items: [
      { color: '#b91c1c', label: 'Very hot (≥ 40 °C)' },
      { color: '#f97316', label: 'Hot (36 – 39.9 °C)' },
      { color: '#facc15', label: 'Warm (32 – 35.9 °C)' },
      { color: '#38bdf8', label: 'Cooler (< 32 °C)' },
      { color: '#94a3b8', label: 'No data' },
    ],
  },
  priority: {
    title: 'Greening priority score (0–100)',
    items: [
      { color: '#dc2626', label: 'Urgent (≥ 70)' },
      { color: '#f97316', label: 'High (55 – 69)' },
      { color: '#facc15', label: 'Medium (40 – 54)' },
      { color: '#4ade80', label: 'Low (< 40)' },
      { color: '#38bdf8', label: 'Water / excluded' },
    ],
  },
  land_cover: {
    title: 'Dominant land cover (WorldCover)',
    items: [
      { color: '#15803d', label: 'Tree cover' },
      { color: '#86efac', label: 'Grass / shrub' },
      { color: '#fde047', label: 'Cropland' },
      { color: '#ef4444', label: 'Built-up' },
      { color: '#d97706', label: 'Bare / sparse' },
      { color: '#0284c7', label: 'Water / wetland' },
    ],
  },
}

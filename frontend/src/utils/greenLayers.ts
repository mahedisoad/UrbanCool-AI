import type {
  GreenCellFeature,
  GreenCellProperties,
  GreenLayer,
  LandCoverShares,
} from '../types/green'

export function getDominantLandCover(lc: LandCoverShares): string {
  const entries: [string, number][] = [
    ['tree', lc.tree],
    ['grass', lc.grass],
    ['crop', lc.crop],
    ['built_up', lc.built_up],
    ['bare', lc.bare],
    ['water', lc.water],
  ]
  entries.sort((a, b) => b[1] - a[1])
  return entries[0][1] > 0 ? entries[0][0] : 'unknown'
}

export function getCellColor(
  props: GreenCellProperties,
  layer: GreenLayer,
): string {
  switch (layer) {
    case 'green_class': {
      if (props.green_class === 'high') return '#15803d'
      if (props.green_class === 'moderate') return '#4ade80'
      if (props.green_class === 'low') return '#facc15'
      if (props.green_class === 'little_none') return '#ea580c'
      return '#94a3b8'
    }
    case 'ndvi': {
      const v = props.mean_ndvi
      if (v === null) return '#94a3b8'
      if (v < 0) return '#64748b'
      if (v >= 0.5) return '#14532d'
      if (v >= 0.3) return '#22c55e'
      if (v >= 0.15) return '#eab308'
      return '#f97316'
    }
    case 'lst': {
      const t = props.mean_lst_c
      if (t === null) return '#94a3b8'
      if (t >= 40) return '#b91c1c'
      if (t >= 36) return '#f97316'
      if (t >= 32) return '#facc15'
      return '#38bdf8'
    }
    case 'priority': {
      const p = props.priority_score
      if (p === null) return '#38bdf8'
      if (p >= 70) return '#dc2626'
      if (p >= 55) return '#f97316'
      if (p >= 40) return '#facc15'
      return '#4ade80'
    }
    case 'land_cover': {
      const dom = getDominantLandCover(props.land_cover)
      if (dom === 'tree') return '#15803d'
      if (dom === 'grass') return '#86efac'
      if (dom === 'crop') return '#fde047'
      if (dom === 'built_up') return '#ef4444'
      if (dom === 'bare') return '#d97706'
      if (dom === 'water') return '#0284c7'
      return '#94a3b8'
    }
  }
}

export function getTopPriorityZones(
  features: GreenCellFeature[],
  limit = 10,
): GreenCellFeature[] {
  return features
    .filter((f) => f.properties.priority_score !== null)
    .slice()
    .sort(
      (a, b) =>
        (b.properties.priority_score ?? 0) - (a.properties.priority_score ?? 0),
    )
    .slice(0, limit)
}

export function getAnalysisBoxBounds(
  lat: number,
  lon: number,
  sizeKm: number,
): [[number, number], [number, number]] {
  const halfKm = sizeKm / 2
  const dLat = halfKm / 111.32
  const cosLat = Math.max(0.1, Math.cos((lat * Math.PI) / 180))
  const dLon = halfKm / (111.32 * cosLat)
  return [
    [lat - dLat, lon - dLon],
    [lat + dLat, lon + dLon],
  ]
}

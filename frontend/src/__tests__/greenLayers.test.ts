import { describe, expect, it } from 'vitest'
import type { GreenCellFeature, GreenCellProperties } from '../types/green'
import {
  getAnalysisBoxBounds,
  getCellColor,
  getTopPriorityZones,
} from '../utils/greenLayers'

function makeProps(
  overrides: Partial<GreenCellProperties> = {},
): GreenCellProperties {
  return {
    cell_id: 'r0_c0',
    center_lat: 23.85,
    center_lon: 90.26,
    mean_ndvi: 0.2,
    mean_lst_c: 37.5,
    green_class: 'low',
    priority_score: 72,
    recommendation: 'plant trees',
    land_cover: {
      tree: 0.1,
      grass: 0.3,
      built_up: 0.4,
      water: 0,
      bare: 0.2,
      crop: 0,
    },
    ...overrides,
  }
}

describe('greenLayers utilities', () => {
  it('computes distinct colors for all 5 layers', () => {
    const p = makeProps()
    expect(getCellColor(p, 'green_class')).toBe('#facc15')
    expect(getCellColor(p, 'ndvi')).toBe('#eab308')
    expect(getCellColor(p, 'lst')).toBe('#f97316')
    expect(getCellColor(p, 'priority')).toBe('#dc2626')
    expect(getCellColor(p, 'land_cover')).toBe('#ef4444')
    expect(getCellColor(makeProps({ priority_score: null }), 'priority')).toBe(
      '#38bdf8',
    )
  })

  it('sorts top priority zones and excludes null/water cells', () => {
    const features: GreenCellFeature[] = [
      {
        type: 'Feature',
        geometry: { type: 'Polygon', coordinates: [[[90.25, 23.85]]] },
        properties: makeProps({ cell_id: 'low_p', priority_score: 30 }),
      },
      {
        type: 'Feature',
        geometry: { type: 'Polygon', coordinates: [[[90.25, 23.85]]] },
        properties: makeProps({ cell_id: 'water', priority_score: null }),
      },
      {
        type: 'Feature',
        geometry: { type: 'Polygon', coordinates: [[[90.25, 23.85]]] },
        properties: makeProps({ cell_id: 'high_p', priority_score: 85 }),
      },
    ]

    const top = getTopPriorityZones(features, 10)
    expect(top.map((f) => f.properties.cell_id)).toEqual(['high_p', 'low_p'])
  })

  it('computes symmetric bounding box around center', () => {
    const [[s, w], [n, e]] = getAnalysisBoxBounds(23.85, 90.26, 2)
    expect(s).toBeLessThan(23.85)
    expect(n).toBeGreaterThan(23.85)
    expect(w).toBeLessThan(90.26)
    expect(e).toBeGreaterThan(90.26)
  })
})

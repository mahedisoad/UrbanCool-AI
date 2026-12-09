import { describe, expect, it } from 'vitest'
import {
  formatNumericValue,
  formatObservedTime,
  getAqiMeta,
  getStaleMinutes,
  getWmoLabel,
  haversineKm,
  windDirectionLabel,
} from '../utils/format'

describe('format utilities', () => {
  it('calculates haversine distance in km', () => {
    const dist = haversineKm(23.85, 90.26, 23.85, 90.26)
    expect(dist).toBe(0)
    // ~20 km between Savar and central Dhaka
    const savarDhaka = haversineKm(23.85, 90.26, 23.81, 90.41)
    expect(savarDhaka).toBeGreaterThan(14)
    expect(savarDhaka).toBeLessThan(20)
  })

  it('formats available and unavailable Value objects honestly', () => {
    expect(
      formatNumericValue({
        value: 31.44,
        unit: 'C',
        source: 'Open-Meteo',
        type: 'forecast_model',
        observed_at: '2026-12-09T14:00',
        available: true,
      }),
    ).toBe('31.4 C')

    expect(
      formatNumericValue({
        value: null,
        unit: 'C',
        source: 'Open-Meteo',
        type: 'forecast_model',
        observed_at: null,
        available: false,
      }),
    ).toBe('Not available')
  })

  it('formats observed time and detects stale data', () => {
    expect(formatObservedTime('2026-12-09T14:30')).toBe('14:30 local')
    expect(formatObservedTime(null)).toBe('Unknown time')

    const now = Date.parse('2026-12-09T15:00:00Z')
    expect(getStaleMinutes('2026-12-09T14:45:00Z', now)).toBeNull()
    expect(getStaleMinutes('2026-12-09T14:15:00Z', now)).toBe(45)
  })

  it('maps AQI, wind direction, and WMO weather codes', () => {
    expect(getAqiMeta(35).label).toBe('Good')
    expect(getAqiMeta(172).label).toBe('Unhealthy')
    expect(getAqiMeta(null).label).toBe('Not available')
    expect(windDirectionLabel(180)).toBe('S')
    expect(getWmoLabel(0)).toBe('Clear sky')
    expect(getWmoLabel(95)).toBe('Thunderstorm')
  })
})

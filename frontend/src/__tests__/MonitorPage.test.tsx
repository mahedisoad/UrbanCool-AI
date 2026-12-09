import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { LocationProvider } from '../context/LocationContext'
import { MonitorPage } from '../pages/MonitorPage'
import type { MonitorResponse, Value } from '../types/monitor'

function val(
  value: number | string | null,
  unit: string,
  source = 'Open-Meteo',
  type: Value['type'] = 'forecast_model',
): Value {
  return {
    value,
    unit,
    source,
    type,
    observed_at: '2026-12-09T14:00',
    available: value !== null,
  }
}

const sampleMonitor: MonitorResponse = {
  lat: 23.85,
  lon: 90.26,
  timezone: 'Asia/Dhaka',
  fetched_at: new Date().toISOString(),
  temperature_c: val(31.2, 'C'),
  feels_like_c: val(34.0, 'C'),
  humidity_pct: val(68, '%'),
  wind_speed_kmh: val(11.5, 'km/h'),
  wind_direction_deg: val(180, 'deg'),
  wind_gusts_kmh: val(18.0, 'km/h'),
  weather_code: val(2, 'wmo_code'),
  cloud_cover_pct: val(30, '%'),
  uv_index: val(null, 'index'),
  rain_probability_pct: val(20, '%'),
  heat_index_c: val(35.1, 'C', 'NWS Rothfusz (from Open-Meteo)'),
  heat_index_category: val('caution', 'category', 'NWS Rothfusz (from Open-Meteo)'),
  heat_index_note: null,
  us_aqi: val(165, 'US AQI', 'Open-Meteo CAMS', 'modeled'),
  pm2_5: val(62.4, 'ug/m3', 'Open-Meteo CAMS', 'modeled'),
  pm10: val(95.0, 'ug/m3', 'Open-Meteo CAMS', 'modeled'),
  ozone: val(54.0, 'ug/m3', 'Open-Meteo CAMS', 'modeled'),
  no2: val(28.0, 'ug/m3', 'Open-Meteo CAMS', 'modeled'),
  so2: val(7.5, 'ug/m3', 'Open-Meteo CAMS', 'modeled'),
  co: val(420.0, 'ug/m3', 'Open-Meteo CAMS', 'modeled'),
  hourly_forecast: [],
  recommendations: [
    {
      id: 'aqi_unhealthy',
      severity: 'danger',
      title: 'Unhealthy air quality',
      text: 'Reduce prolonged outdoor exertion.',
      trigger_value: 'US AQI 165',
    },
  ],
  warnings: [],
}

function renderMonitor() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <LocationProvider>
          <MonitorPage />
        </LocationProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('MonitorPage', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('renders weather, AQI, source badges, and Not available for missing values', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => sampleMonitor,
      }),
    )

    renderMonitor()

    expect(await screen.findByText('31.2 C')).toBeInTheDocument()
    expect(screen.getByText('165 · Unhealthy')).toBeInTheDocument()
    expect(screen.getByText('Unhealthy air quality')).toBeInTheDocument()
    expect(screen.getByText('Not available')).toBeInTheDocument()
    expect(screen.getAllByText(/Source: Open-Meteo/i).length).toBeGreaterThan(0)
  })

  it('shows error box with retry button when backend is unreachable (A3)', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockRejectedValue(new Error('Network error')),
    )

    renderMonitor()

    expect(
      await screen.findByText('Could not load environmental conditions'),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Retry/i })).toBeInTheDocument()
  })
})

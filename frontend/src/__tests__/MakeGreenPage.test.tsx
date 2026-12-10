import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { LocationProvider } from '../context/LocationContext'
import { MakeGreenPage } from '../pages/MakeGreenPage'
import type { GreenResult } from '../types/green'

vi.mock('../components/green/GreenMap', () => ({
  GreenMap: ({ activeLayer }: { activeLayer: string }) => (
    <div data-testid="mock-green-map">map:{activeLayer}</div>
  ),
}))

const sampleResult: GreenResult = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [90.25, 23.85],
            [90.251, 23.85],
            [90.251, 23.851],
            [90.25, 23.851],
            [90.25, 23.85],
          ],
        ],
      },
      properties: {
        cell_id: 'r0_c0',
        center_lat: 23.8505,
        center_lon: 90.2505,
        mean_ndvi: 0.18,
        mean_lst_c: 36.4,
        green_class: 'low',
        priority_score: 76.5,
        recommendation: 'plant trees',
        land_cover: {
          tree: 0.1,
          grass: 0.25,
          built_up: 0.4,
          water: 0,
          bare: 0.25,
          crop: 0,
        },
      },
    },
  ],
  meta: {
    center: { lat: 23.85, lon: 90.26 },
    size_km: 2,
    utm_epsg: 'EPSG:32646',
    generated_at: '2026-12-10T04:00:00Z',
    cached: false,
    image_dates: {
      sentinel2_ndvi: ['2026-11-26', '2026-12-06'],
      landsat_lst: ['2026-11-10', '2026-12-04'],
    },
    cloud_percent: {
      sentinel2_ndvi: 10.5,
      landsat_lst: 9.3,
    },
    valid_pixel_percent: {
      sentinel2_ndvi: 100,
    },
    summary: {
      cell_count: 1,
      ndvi_min: 0.18,
      ndvi_mean: 0.18,
      ndvi_max: 0.18,
      lst_min_c: 36.4,
      lst_mean_c: 36.4,
      lst_max_c: 36.4,
    },
    resolution_notes: 'Sentinel-2 20 m, Landsat ~100 m.',
    weights: { ndvi: 0.5, lst: 0.35, built_up: 0.15 },
    method_version: '1.0.0',
    timings_s: { total_s: 45.8 },
    source: 'Microsoft Planetary Computer STAC',
    type: 'satellite_derived',
  },
}

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <LocationProvider>
          <MakeGreenPage />
        </LocationProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('MakeGreenPage', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('runs analysis, switches layers, shows dates/cloud/disclaimer, and supports Planner export', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = input.toString()
        if (url.includes('/api/green/analyze')) {
          return { ok: true, json: async () => ({ job_id: 'job123' }) }
        }
        if (url.includes('/api/green/status/job123')) {
          return {
            ok: true,
            json: async () => ({
              job_id: 'job123',
              state: 'done',
              step: 'done',
              progress: 100,
              error: null,
            }),
          }
        }
        if (url.includes('/api/green/result/job123')) {
          return { ok: true, json: async () => sampleResult }
        }
        return { ok: false, status: 404 }
      }),
    )

    renderPage()

    fireEvent.click(screen.getByRole('button', { name: /Analyze this area/i }))

    expect(
      await screen.findByText(/Top 10 Priority Zones/i),
    ).toBeInTheDocument()
    expect(screen.getByText(/2026-11-26, 2026-12-06/)).toBeInTheDocument()
    expect(screen.getByText(/2026-11-10, 2026-12-04/)).toBeInTheDocument()
    expect(screen.getByText(/Mean cloud: 10.5%/)).toBeInTheDocument()
    expect(screen.getByText(/Mean cloud: 9.3%/)).toBeInTheDocument()
    expect(
      screen.getByText(/Thermal \(Landsat\) scenes may span different weeks/i),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/exact cooling cannot be guaranteed/i),
    ).toBeInTheDocument()

    // Switch layer to Surface temp
    fireEvent.click(screen.getByRole('tab', { name: /Surface temp/i }))
    expect(
      screen.getByText(/Land surface temperature \(°C\)/i),
    ).toBeInTheDocument()

    // Switch to Planner mode
    fireEvent.click(screen.getByRole('button', { name: 'Planner' }))
    expect(
      screen.getByRole('link', { name: /Download GeoJSON/i }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: /Download CSV/i }),
    ).toBeInTheDocument()
  })

  it('shows error box with retry button when analysis fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockRejectedValue(new Error('Request timed out')),
    )

    renderPage()

    fireEvent.click(screen.getByRole('button', { name: /Analyze this area/i }))

    expect(
      await screen.findByText(/Satellite analysis unavailable/i),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Retry/i })).toBeInTheDocument()
  })
})

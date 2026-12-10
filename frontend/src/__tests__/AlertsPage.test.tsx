import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { LocationProvider } from '../context/LocationContext'
import { AlertsPage } from '../pages/AlertsPage'

describe('AlertsPage', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('renders push status, alert toggles, and required USGS/iPhone disclaimers', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => [],
      }),
    )

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <LocationProvider>
            <AlertsPage />
          </LocationProvider>
        </MemoryRouter>
      </QueryClientProvider>,
    )

    expect(screen.getByText('Environmental Alerts')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: /Enable notifications/i }),
    ).toBeInTheDocument()
    expect(screen.getByLabelText(/Rain/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/Earthquake Events/i)).toBeInTheDocument()
    expect(
      screen.getByText(/Earthquake alerts are event notifications from USGS, not early warning/i),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/iPhone needs the site added to Home Screen for web push/i),
    ).toBeInTheDocument()
  })
})

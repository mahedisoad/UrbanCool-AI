import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { LocationProvider } from '../context/LocationContext'
import { AboutPage } from '../pages/AboutPage'

describe('AboutPage', () => {
  it('renders data sources, honesty rules, and limitations', () => {
    const queryClient = new QueryClient()
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <LocationProvider>
            <AboutPage />
          </LocationProvider>
        </MemoryRouter>
      </QueryClientProvider>,
    )

    expect(screen.getByText('About UrbanCool AI')).toBeInTheDocument()
    expect(screen.getByText(/Open-Meteo Weather & Geocoding/i)).toBeInTheDocument()
    expect(screen.getByText(/Microsoft Planetary Computer STAC/i)).toBeInTheDocument()
    expect(screen.getByText(/No O₂ or local CO₂ readings/i)).toBeInTheDocument()
    expect(screen.getByText(/never guarantees an exact temperature drop/i)).toBeInTheDocument()
  })
})

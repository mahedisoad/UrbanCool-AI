import { API_BASE_URL, REQUEST_TIMEOUT_MS } from '../config/constants'
import type { GeocodeResult, MonitorResponse } from '../types/monitor'

async function fetchJson<T>(url: string): Promise<T> {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
  try {
    const res = await fetch(url, { signal: controller.signal })
    if (!res.ok) {
      throw new Error(`Request failed (${res.status})`)
    }
    return (await res.json()) as T
  } finally {
    window.clearTimeout(timer)
  }
}

export function searchGeocode(query: string): Promise<GeocodeResult[]> {
  const params = new URLSearchParams({ q: query })
  return fetchJson<GeocodeResult[]>(`${API_BASE_URL}/api/geocode?${params}`)
}

export function fetchMonitor(lat: number, lon: number): Promise<MonitorResponse> {
  const params = new URLSearchParams({
    lat: lat.toFixed(4),
    lon: lon.toFixed(4),
  })
  return fetchJson<MonitorResponse>(`${API_BASE_URL}/api/monitor?${params}`)
}

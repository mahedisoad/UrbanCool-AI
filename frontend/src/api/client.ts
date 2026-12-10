import { API_BASE_URL, REQUEST_TIMEOUT_MS } from '../config/constants'
import type { AlertHistoryItem, AlertPrefs, QuakeEvent } from '../types/alerts'
import type { GreenJobStatus, GreenResult } from '../types/green'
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

export async function startGreenAnalysis(
  lat: number,
  lon: number,
  sizeKm: number,
): Promise<{ job_id: string }> {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
  try {
    const res = await fetch(`${API_BASE_URL}/api/green/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lat, lon, size_km: sizeKm }),
      signal: controller.signal,
    })
    if (!res.ok) {
      throw new Error(`Analyze request failed (${res.status})`)
    }
    return (await res.json()) as { job_id: string }
  } finally {
    window.clearTimeout(timer)
  }
}

export function fetchGreenStatus(jobId: string): Promise<GreenJobStatus> {
  return fetchJson<GreenJobStatus>(`${API_BASE_URL}/api/green/status/${jobId}`)
}

export function fetchGreenResult(jobId: string): Promise<GreenResult> {
  return fetchJson<GreenResult>(`${API_BASE_URL}/api/green/result/${jobId}`)
}

export function getGreenExportUrl(
  jobId: string,
  format: 'geojson' | 'csv',
): string {
  return `${API_BASE_URL}/api/green/export/${jobId}?format=${format}`
}

export async function subscribeAlerts(payload: {
  fcm_token: string
  lat: number
  lon: number
  location_name: string
  prefs: AlertPrefs
}): Promise<{ token_id: string; status: string }> {
  const res = await fetch(`${API_BASE_URL}/api/alerts/subscribe`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (!res.ok) throw new Error(`Subscribe failed (${res.status})`)
  return (await res.json()) as { token_id: string; status: string }
}

export async function updateAlertPrefs(payload: {
  token_id: string
  lat?: number
  lon?: number
  location_name?: string
  prefs?: AlertPrefs
}): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE_URL}/api/alerts/prefs`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (!res.ok) throw new Error(`Update failed (${res.status})`)
  return (await res.json()) as { status: string }
}

export async function deleteAlertSubscription(
  tokenId: string,
): Promise<{ deleted: boolean }> {
  const params = new URLSearchParams({ token_id: tokenId })
  const res = await fetch(`${API_BASE_URL}/api/alerts/subscription?${params}`, {
    method: 'DELETE',
  })
  if (!res.ok) throw new Error(`Delete failed (${res.status})`)
  return (await res.json()) as { deleted: boolean }
}

export function fetchAlertHistory(tokenId: string): Promise<AlertHistoryItem[]> {
  const params = new URLSearchParams({ token_id: tokenId })
  return fetchJson<AlertHistoryItem[]>(`${API_BASE_URL}/api/alerts/history?${params}`)
}

export async function sendTestAlert(
  tokenId: string,
  locationName: string,
): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE_URL}/api/alerts/test`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token_id: tokenId, location_name: locationName }),
  })
  if (!res.ok) throw new Error(`Test push failed (${res.status})`)
  return (await res.json()) as { status: string }
}

export function fetchQuakes(
  lat: number,
  lon: number,
  radiusKm: number,
): Promise<QuakeEvent[]> {
  const params = new URLSearchParams({
    lat: lat.toFixed(4),
    lon: lon.toFixed(4),
    radius_km: String(radiusKm),
  })
  return fetchJson<QuakeEvent[]>(`${API_BASE_URL}/api/quakes?${params}`)
}

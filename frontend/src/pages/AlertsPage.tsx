import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Bell, BellOff, Send, Trash2, Zap } from 'lucide-react'
import { useEffect, useState } from 'react'
import {
  deleteAlertSubscription,
  fetchAlertHistory,
  fetchQuakes,
  sendTestAlert,
  subscribeAlerts,
  updateAlertPrefs,
} from '../api/client'
import { AppShell } from '../components/AppShell'
import { ErrorBox } from '../components/ErrorBox'
import { SourceBadge } from '../components/SourceBadge'
import { AlertHistory } from '../components/alerts/AlertHistory'
import { AlertToggleRow } from '../components/alerts/AlertToggleRow'
import { useLocationContext } from '../context/LocationContext'
import {
  requestFcmToken,
  subscribeForegroundMessages,
} from '../services/firebaseMessaging'
import { DEFAULT_ALERT_PREFS, type AlertPrefs } from '../types/alerts'

const TOKEN_ID_KEY = 'urbancool_alert_token_id_v1'
const PREFS_KEY = 'urbancool_alert_prefs_v1'

function loadTokenId(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_ID_KEY)
  } catch {
    return null
  }
}

function loadPrefs(): AlertPrefs {
  try {
    const raw = window.localStorage.getItem(PREFS_KEY)
    if (!raw) return DEFAULT_ALERT_PREFS
    return { ...DEFAULT_ALERT_PREFS, ...(JSON.parse(raw) as Partial<AlertPrefs>) }
  } catch {
    return DEFAULT_ALERT_PREFS
  }
}

export function AlertsPage() {
  const { location } = useLocationContext()
  const queryClient = useQueryClient()

  const [tokenId, setTokenId] = useState<string | null>(loadTokenId)
  const [prefs, setPrefs] = useState<AlertPrefs>(loadPrefs)
  const [statusMsg, setStatusMsg] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const permission =
    typeof Notification !== 'undefined' ? Notification.permission : 'default'

  const pushState =
    permission === 'denied'
      ? 'blocked'
      : tokenId && permission === 'granted'
        ? 'enabled'
        : 'not enabled'

  useEffect(() => {
    try {
      window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs))
    } catch {
      // Ignore storage errors
    }
  }, [prefs])

  useEffect(() => {
    const unsub = subscribeForegroundMessages((payload) => {
      const title = payload.notification?.title || 'UrbanCool Alert'
      const body = payload.notification?.body || ''
      setStatusMsg(`${title}: ${body}`)
      if (tokenId) {
        void queryClient.invalidateQueries({ queryKey: ['alert-history', tokenId] })
      }
    })
    return () => {
      if (unsub) unsub()
    }
  }, [tokenId, queryClient])

  const historyQuery = useQuery({
    queryKey: ['alert-history', tokenId],
    queryFn: () => fetchAlertHistory(tokenId!),
    enabled: Boolean(tokenId),
  })

  const quakesQuery = useQuery({
    queryKey: [
      'quakes',
      location.lat.toFixed(2),
      location.lon.toFixed(2),
      prefs.quake_radius_km,
    ],
    queryFn: () => fetchQuakes(location.lat, location.lon, prefs.quake_radius_km),
  })

  async function handleEnablePush() {
    setBusy(true)
    setErrorMsg(null)
    setStatusMsg(null)
    try {
      const fcmToken = await requestFcmToken()
      const res = await subscribeAlerts({
        fcm_token: fcmToken,
        lat: location.lat,
        lon: location.lon,
        location_name: location.name,
        prefs,
      })
      setTokenId(res.token_id)
      window.localStorage.setItem(TOKEN_ID_KEY, res.token_id)
      setStatusMsg('Notifications enabled and saved for your location.')
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to enable push.')
    } finally {
      setBusy(false)
    }
  }

  async function handleSavePrefs(nextPrefs: AlertPrefs, updateLocation = false) {
    setPrefs(nextPrefs)
    if (!tokenId) return
    setErrorMsg(null)
    try {
      await updateAlertPrefs({
        token_id: tokenId,
        ...(updateLocation
          ? { lat: location.lat, lon: location.lon, location_name: location.name }
          : {}),
        prefs: nextPrefs,
      })
      if (updateLocation) {
        setStatusMsg(`Alert location updated to ${location.name}.`)
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Could not save preferences.',
      )
    }
  }

  async function handleSendTest() {
    if (!tokenId) return
    setBusy(true)
    setErrorMsg(null)
    setStatusMsg(null)
    try {
      await sendTestAlert(tokenId, location.name)
      setStatusMsg('Test notification sent.')
      await queryClient.invalidateQueries({ queryKey: ['alert-history', tokenId] })
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Could not send test notification.',
      )
    } finally {
      setBusy(false)
    }
  }

  async function handleDeleteData() {
    if (!tokenId) return
    setBusy(true)
    setErrorMsg(null)
    setStatusMsg(null)
    try {
      await deleteAlertSubscription(tokenId)
      window.localStorage.removeItem(TOKEN_ID_KEY)
      setTokenId(null)
      setStatusMsg('Your alert subscription and history have been deleted.')
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Delete failed.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AppShell>
      <div className="space-y-4">
        {/* Push Status Card */}
        <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              {pushState === 'enabled' ? (
                <Bell className="w-5 h-5 text-teal-600" />
              ) : (
                <BellOff className="w-5 h-5 text-slate-400" />
              )}
              <div>
                <h1 className="text-base font-bold text-slate-900 dark:text-white">
                  Environmental Alerts
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Push status:{' '}
                  <span className="font-semibold capitalize">{pushState}</span>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void handleEnablePush()}
                disabled={busy}
                className="px-3.5 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
              >
                {pushState === 'enabled'
                  ? 'Re-register notifications'
                  : 'Enable notifications'}
              </button>

              {tokenId && (
                <button
                  type="button"
                  onClick={() => void handleSendTest()}
                  disabled={busy}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5 text-teal-600" />
                  Send test notification
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
            <span className="text-slate-600 dark:text-slate-400">
              Selected location:{' '}
              <strong className="text-slate-900 dark:text-slate-100">
                {location.name}
              </strong>
            </span>
            {tokenId && (
              <button
                type="button"
                onClick={() => void handleSavePrefs(prefs, true)}
                className="text-teal-600 hover:underline font-medium cursor-pointer"
              >
                Update location
              </button>
            )}
          </div>

          {statusMsg && (
            <div className="rounded-lg bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 px-3 py-2 text-xs text-teal-800 dark:text-teal-200">
              {statusMsg}
            </div>
          )}

          {errorMsg && <ErrorBox message={errorMsg} />}
        </section>

        {/* Alert Toggles */}
        <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm p-4">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-1">
            Alert Types &amp; Thresholds
          </h2>

          <AlertToggleRow
            id="toggle-rain"
            label="Rain"
            description="Forecast rain probability in the next 3 hours"
            checked={prefs.rain}
            onChange={(v) => void handleSavePrefs({ ...prefs, rain: v })}
          >
            <label className="inline-flex items-center gap-2 text-[11px] text-slate-600 dark:text-slate-400">
              Threshold (%):
              <input
                type="number"
                min={10}
                max={100}
                value={prefs.rain_threshold_pct}
                onChange={(e) =>
                  void handleSavePrefs({
                    ...prefs,
                    rain_threshold_pct: Number(e.target.value) || 60,
                  })
                }
                className="w-16 rounded border border-slate-300 dark:border-slate-700 bg-transparent px-2 py-0.5 text-xs"
              />
            </label>
          </AlertToggleRow>

          <AlertToggleRow
            id="toggle-storm"
            label="Storm"
            description="Thunderstorm weather code or wind gusts ≥ 60 km/h"
            checked={prefs.storm}
            onChange={(v) => void handleSavePrefs({ ...prefs, storm: v })}
          />

          <AlertToggleRow
            id="toggle-heatwave"
            label="Heatwave"
            description="Heat index ≥ 40 °C across 2 or more forecast days"
            checked={prefs.heatwave}
            onChange={(v) => void handleSavePrefs({ ...prefs, heatwave: v })}
          />

          <AlertToggleRow
            id="toggle-extreme-heat"
            label="Extreme Heat"
            description="Heat index ≥ 46 °C"
            checked={prefs.extreme_heat}
            onChange={(v) => void handleSavePrefs({ ...prefs, extreme_heat: v })}
          />

          <AlertToggleRow
            id="toggle-air"
            label="Unhealthy Air"
            description="Modeled US AQI threshold (Open-Meteo CAMS)"
            checked={prefs.unhealthy_air}
            onChange={(v) => void handleSavePrefs({ ...prefs, unhealthy_air: v })}
          >
            <label className="inline-flex items-center gap-2 text-[11px] text-slate-600 dark:text-slate-400">
              US AQI threshold:
              <select
                value={prefs.aqi_threshold}
                onChange={(e) =>
                  void handleSavePrefs({
                    ...prefs,
                    aqi_threshold: Number(e.target.value),
                  })
                }
                className="rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-0.5 text-xs"
              >
                <option value={151}>151+ (Unhealthy)</option>
                <option value={101}>101+ (Sensitive groups)</option>
              </select>
            </label>
          </AlertToggleRow>

          <AlertToggleRow
            id="toggle-cloudy"
            label="Cloudy"
            description="Cloud cover ≥ 90% for the next 3 hours (low priority)"
            checked={prefs.cloudy}
            onChange={(v) => void handleSavePrefs({ ...prefs, cloudy: v })}
          />

          <AlertToggleRow
            id="toggle-quake"
            label="Earthquake Events"
            description="USGS M ≥ 4.5 event notifications (not early warning)"
            checked={prefs.earthquake}
            onChange={(v) => void handleSavePrefs({ ...prefs, earthquake: v })}
          >
            <label className="inline-flex items-center gap-2 text-[11px] text-slate-600 dark:text-slate-400">
              Radius (km):
              <input
                type="number"
                min={50}
                max={2000}
                step={50}
                value={prefs.quake_radius_km}
                onChange={(e) =>
                  void handleSavePrefs({
                    ...prefs,
                    quake_radius_km: Number(e.target.value) || 500,
                  })
                }
                className="w-20 rounded border border-slate-300 dark:border-slate-700 bg-transparent px-2 py-0.5 text-xs"
              />
            </label>
          </AlertToggleRow>
        </section>

        {/* Nearby USGS Earthquakes */}
        <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm p-4 space-y-2">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-purple-600" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Recent USGS Earthquakes (within {prefs.quake_radius_km} km)
            </h2>
          </div>

          {quakesQuery.isLoading && (
            <p className="text-xs text-slate-500">Checking USGS feed…</p>
          )}
          {quakesQuery.isError && (
            <ErrorBox message="Could not load USGS earthquake feed." />
          )}
          {quakesQuery.data && quakesQuery.data.length === 0 && (
            <p className="text-xs text-slate-500">
              No M ≥ 4.5 earthquakes recorded within {prefs.quake_radius_km} km in
              the last 24 hours.
            </p>
          )}
          {quakesQuery.data && quakesQuery.data.length > 0 && (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {quakesQuery.data.slice(0, 5).map((q) => (
                <li key={q.id} className="py-2">
                  <div className="font-semibold text-slate-900 dark:text-slate-100">
                    M{q.magnitude} — {q.place}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {q.distance_km} km away · {new Date(q.time_utc).toLocaleString()}
                  </div>
                </li>
              ))}
            </ul>
          )}

          <SourceBadge
            source="USGS Earthquake Hazards Program"
            type="measured"
            observedAt={quakesQuery.data?.[0]?.time_utc ?? null}
          />
        </section>

        {/* Alert History */}
        <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Alert History (last 50)
            </h2>
            {tokenId && (
              <button
                type="button"
                onClick={() => void handleDeleteData()}
                disabled={busy}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-red-300 dark:border-red-900 text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/40 text-xs font-medium cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete my data
              </button>
            )}
          </div>

          {!tokenId ? (
            <p className="text-xs text-slate-500">
              Enable notifications above to view your alert history.
            </p>
          ) : historyQuery.isLoading ? (
            <p className="text-xs text-slate-500">Loading history…</p>
          ) : historyQuery.isError ? (
            <ErrorBox message="Could not load alert history." />
          ) : (
            <AlertHistory items={historyQuery.data ?? []} />
          )}
        </section>

        {/* Required Disclaimers */}
        <footer className="rounded-xl bg-slate-100 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 p-3.5 text-xs text-slate-600 dark:text-slate-400 space-y-1">
          <p>
            Earthquake alerts are event notifications from USGS, not early
            warning.
          </p>
          <p>iPhone needs the site added to Home Screen for web push.</p>
        </footer>
      </div>
    </AppShell>
  )
}

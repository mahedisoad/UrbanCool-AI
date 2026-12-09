import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import {
  DEFAULT_LOCATION,
  FOLLOW_ME_MOVE_KM,
  LOCATION_STORAGE_KEY,
} from '../config/constants'
import type { SavedLocation } from '../types/monitor'
import { haversineKm } from '../utils/format'

interface LocationContextValue {
  location: SavedLocation
  setLocation: (loc: SavedLocation) => void
  followMe: boolean
  setFollowMe: (enabled: boolean) => void
  gpsError: string | null
  clearGpsError: () => void
  requestGpsOnce: () => void
}

const LocationContext = createContext<LocationContextValue | null>(null)

function loadSavedLocation(): SavedLocation {
  try {
    const raw = window.localStorage.getItem(LOCATION_STORAGE_KEY)
    if (!raw) return DEFAULT_LOCATION
    const parsed = JSON.parse(raw) as Partial<SavedLocation>
    if (
      typeof parsed.lat === 'number' &&
      typeof parsed.lon === 'number' &&
      typeof parsed.name === 'string'
    ) {
      return { name: parsed.name, lat: parsed.lat, lon: parsed.lon }
    }
  } catch {
    // Fall back to default location if storage is unreadable
  }
  return DEFAULT_LOCATION
}

export function LocationProvider({ children }: { children: ReactNode }) {
  const [location, setLocationState] = useState<SavedLocation>(loadSavedLocation)
  const [followMe, setFollowMe] = useState(false)
  const [gpsError, setGpsError] = useState<string | null>(null)
  const lastLocationRef = useRef(location)

  useEffect(() => {
    lastLocationRef.current = location
  }, [location])

  const setLocation = useCallback((loc: SavedLocation) => {
    setLocationState(loc)
    setGpsError(null)
    try {
      window.localStorage.setItem(LOCATION_STORAGE_KEY, JSON.stringify(loc))
    } catch {
      // Ignore storage quota errors
    }
  }, [])

  const clearGpsError = useCallback(() => setGpsError(null), [])

  const requestGpsOnce = useCallback(() => {
    if (!('geolocation' in navigator)) {
      setGpsError('Geolocation is not supported in this browser.')
      return
    }
    setGpsError(null)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocation({
          name: `My Location (${pos.coords.latitude.toFixed(2)}, ${pos.coords.longitude.toFixed(2)})`,
          lat: pos.coords.latitude,
          lon: pos.coords.longitude,
        })
      },
      (err) => {
        setGpsError(
          err.code === err.PERMISSION_DENIED
            ? 'Location permission denied. Search or click the map instead.'
            : 'Unable to determine your GPS location.',
        )
      },
      { timeout: 10000, maximumAge: 60000 },
    )
  }, [setLocation])

  useEffect(() => {
    if (!followMe || !('geolocation' in navigator)) return
    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const dist = haversineKm(
          lastLocationRef.current.lat,
          lastLocationRef.current.lon,
          pos.coords.latitude,
          pos.coords.longitude,
        )
        if (dist > FOLLOW_ME_MOVE_KM) {
          setLocation({
            name: `My Location (${pos.coords.latitude.toFixed(2)}, ${pos.coords.longitude.toFixed(2)})`,
            lat: pos.coords.latitude,
            lon: pos.coords.longitude,
          })
        }
      },
      () => {
        setGpsError('Follow-me GPS stopped because location access failed.')
        setFollowMe(false)
      },
      { enableHighAccuracy: false, maximumAge: 60000 },
    )
    return () => navigator.geolocation.clearWatch(watchId)
  }, [followMe, setLocation])

  return (
    <LocationContext.Provider
      value={{
        location,
        setLocation,
        followMe,
        setFollowMe,
        gpsError,
        clearGpsError,
        requestGpsOnce,
      }}
    >
      {children}
    </LocationContext.Provider>
  )
}

export function useLocationContext(): LocationContextValue {
  const ctx = useContext(LocationContext)
  if (!ctx) {
    throw new Error('useLocationContext must be used inside LocationProvider')
  }
  return ctx
}

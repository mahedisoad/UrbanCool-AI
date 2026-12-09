import { useQuery } from '@tanstack/react-query'
import { LocateFixed, MapPin, RefreshCw, Search } from 'lucide-react'
import { useState } from 'react'
import { searchGeocode } from '../api/client'
import { useLocationContext } from '../context/LocationContext'
import type { GeocodeResult } from '../types/monitor'
import { MapPicker } from './MapPicker'

interface LocationBarProps {
  lastUpdated?: string | null
  isRefreshing?: boolean
  onRefresh?: () => void
}

export function LocationBar({
  lastUpdated,
  isRefreshing,
  onRefresh,
}: LocationBarProps) {
  const {
    location,
    setLocation,
    followMe,
    setFollowMe,
    gpsError,
    requestGpsOnce,
  } = useLocationContext()

  const [query, setQuery] = useState('')
  const [submittedQuery, setSubmittedQuery] = useState('')
  const [showMap, setShowMap] = useState(false)

  const { data: results, isFetching: isSearching } = useQuery({
    queryKey: ['geocode', submittedQuery],
    queryFn: () => searchGeocode(submittedQuery),
    enabled: submittedQuery.trim().length >= 2,
  })

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (query.trim().length >= 2) {
      setSubmittedQuery(query.trim())
    }
  }

  function handleSelectPlace(place: GeocodeResult) {
    const label = [place.name, place.admin1, place.country]
      .filter(Boolean)
      .join(', ')
    setLocation({ name: label, lat: place.lat, lon: place.lon })
    setSubmittedQuery('')
    setQuery('')
  }

  return (
    <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
      <div className="max-w-5xl mx-auto px-3 sm:px-6 py-3 space-y-2.5">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
          <form onSubmit={handleSearchSubmit} className="relative flex-1">
            <div className="flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search city or neighborhood..."
                aria-label="Search city or neighborhood"
                className="w-full bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
              />
              <button
                type="submit"
                className="px-2.5 py-1 rounded-md bg-teal-600 hover:bg-teal-700 text-white text-xs font-medium cursor-pointer shrink-0"
              >
                {isSearching ? '...' : 'Search'}
              </button>
            </div>

            {results && results.length > 0 && submittedQuery && (
              <ul className="absolute z-20 left-0 right-0 mt-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg max-h-60 overflow-y-auto">
                {results.map((place, idx) => (
                  <li key={`${place.lat}-${place.lon}-${idx}`}>
                    <button
                      type="button"
                      onClick={() => handleSelectPlace(place)}
                      className="w-full text-left px-3 py-2 text-xs hover:bg-teal-50 dark:hover:bg-slate-800 flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <span className="font-medium text-slate-900 dark:text-slate-100">
                        {place.name}
                        {place.admin1 ? `, ${place.admin1}` : ''}
                        {place.country ? `, ${place.country}` : ''}
                      </span>
                      <span className="text-slate-400 shrink-0">
                        {place.lat.toFixed(2)}, {place.lon.toFixed(2)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {results && results.length === 0 && submittedQuery && !isSearching && (
              <div className="absolute z-20 left-0 right-0 mt-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg px-3 py-2 text-xs text-slate-500">
                No matching places found for "{submittedQuery}".
              </div>
            )}
          </form>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={requestGpsOnce}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <LocateFixed className="w-3.5 h-3.5 text-teal-600" />
              Use GPS
            </button>

            <button
              type="button"
              onClick={() => setShowMap((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5 text-teal-600" />
              {showMap ? 'Hide map' : 'Pick on map'}
            </button>

            <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={followMe}
                onChange={(e) => setFollowMe(e.target.checked)}
                className="accent-teal-600"
              />
              Follow me
            </label>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
          <div className="flex items-center gap-1.5 min-w-0">
            <MapPin className="w-3.5 h-3.5 text-teal-600 shrink-0" />
            <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
              {location.name}
            </span>
            <span className="text-slate-400 shrink-0">
              ({location.lat.toFixed(2)}, {location.lon.toFixed(2)})
            </span>
          </div>

          <div className="flex items-center gap-2">
            {lastUpdated && (
              <span className="text-[11px] text-slate-500">
                Updated: {new Date(lastUpdated).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            )}
            {onRefresh && (
              <button
                type="button"
                onClick={onRefresh}
                disabled={isRefreshing}
                aria-label="Refresh environmental data"
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 text-teal-600 font-medium cursor-pointer disabled:opacity-50"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
                />
                Refresh
              </button>
            )}
          </div>
        </div>

        {gpsError && (
          <p className="text-xs text-amber-700 dark:text-amber-300">{gpsError}</p>
        )}

        {showMap && (
          <MapPicker
            lat={location.lat}
            lon={location.lon}
            onSelect={(lat, lon) =>
              setLocation({
                name: `Pinned (${lat.toFixed(2)}, ${lon.toFixed(2)})`,
                lat,
                lon,
              })
            }
          />
        )}
      </div>
    </div>
  )
}

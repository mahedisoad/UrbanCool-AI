import { useQuery } from '@tanstack/react-query'
import {
  CloudRain,
  Droplets,
  HelpCircle,
  Sun,
  Thermometer,
  Wind,
} from 'lucide-react'
import { useState } from 'react'
import { fetchMonitor } from '../api/client'
import { AqiGauge } from '../components/AqiGauge'
import { AppShell } from '../components/AppShell'
import { ErrorBox } from '../components/ErrorBox'
import { ForecastStrip } from '../components/ForecastStrip'
import { HeatIndexBadge } from '../components/HeatIndexBadge'
import { RecommendationCard } from '../components/RecommendationCard'
import { Skeleton } from '../components/Skeleton'
import { SourceBadge } from '../components/SourceBadge'
import { StatCard } from '../components/StatCard'
import { useLocationContext } from '../context/LocationContext'
import {
  formatNumericValue,
  getStaleMinutes,
  getWmoLabel,
  windDirectionLabel,
} from '../utils/format'

export function MonitorPage() {
  const { location } = useLocationContext()
  const [showO2Note, setShowO2Note] = useState(false)

  const { data, isLoading, isError, error, isFetching, refetch } = useQuery({
    queryKey: ['monitor', location.lat.toFixed(4), location.lon.toFixed(4)],
    queryFn: () => fetchMonitor(location.lat, location.lon),
    staleTime: 5 * 60 * 1000,
  })

  const staleMinutes = data ? getStaleMinutes(data.fetched_at) : null

  const wmoCode =
    data?.weather_code.available && typeof data.weather_code.value === 'number'
      ? data.weather_code.value
      : null

  const windDirDeg =
    data?.wind_direction_deg.available &&
    typeof data.wind_direction_deg.value === 'number'
      ? data.wind_direction_deg.value
      : null

  return (
    <AppShell
      lastUpdated={data?.fetched_at ?? null}
      isRefreshing={isFetching}
      onRefresh={() => void refetch()}
    >
      <div className="space-y-4">
        {isLoading && <Skeleton />}

        {isError && !data && (
          <ErrorBox
            title="Could not load environmental conditions"
            message={
              error instanceof Error
                ? error.message
                : 'Check your connection and try again.'
            }
            onRetry={() => void refetch()}
          />
        )}

        {data && (
          <>
            {data.warnings.length > 0 && (
              <ErrorBox
                title="Partial data notice"
                message={data.warnings.join(' ')}
                onRetry={() => void refetch()}
              />
            )}

            {/* Hero Card */}
            <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm p-4 sm:p-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-xs font-medium text-teal-600 dark:text-teal-400">
                    <Thermometer className="w-4 h-4" />
                    <span>{getWmoLabel(wmoCode)}</span>
                  </div>
                  <div className="mt-1 flex items-baseline gap-3">
                    <span className="text-4xl font-bold tracking-tight text-slate-900 dark:text-white">
                      {formatNumericValue(data.temperature_c)}
                    </span>
                    <span className="text-sm text-slate-500 dark:text-slate-400">
                      Feels like {formatNumericValue(data.feels_like_c)}
                    </span>
                  </div>
                </div>

                <HeatIndexBadge
                  heatIndex={data.heat_index_c}
                  category={data.heat_index_category}
                  note={data.heat_index_note}
                />
              </div>

              <SourceBadge
                source={data.temperature_c.source}
                type={data.temperature_c.type}
                observedAt={data.temperature_c.observed_at}
                staleMinutes={staleMinutes}
              />
            </section>

            {/* Advice Section */}
            <section className="space-y-2">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Guidance
              </h2>
              <div className="space-y-2">
                {data.recommendations.map((rec) => (
                  <RecommendationCard key={rec.id} item={rec} />
                ))}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                General environmental guidance only, not medical advice.
              </p>
            </section>

            {/* Weather Grid */}
            <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <StatCard
                label="Humidity"
                icon={<Droplets className="w-3.5 h-3.5 text-teal-600" />}
                displayValue={formatNumericValue(data.humidity_pct, 0)}
                meta={data.humidity_pct}
                staleMinutes={staleMinutes}
              />
              <StatCard
                label="Wind"
                icon={<Wind className="w-3.5 h-3.5 text-teal-600" />}
                displayValue={formatNumericValue(data.wind_speed_kmh, 1)}
                subtext={
                  windDirDeg !== null
                    ? `Direction: ${windDirectionLabel(windDirDeg)} (${Math.round(windDirDeg)}°)`
                    : undefined
                }
                meta={data.wind_speed_kmh}
                staleMinutes={staleMinutes}
              />
              <StatCard
                label="UV Index"
                icon={<Sun className="w-3.5 h-3.5 text-amber-500" />}
                displayValue={formatNumericValue(data.uv_index, 1)}
                meta={data.uv_index}
                staleMinutes={staleMinutes}
              />
              <StatCard
                label="Rain Chance"
                icon={<CloudRain className="w-3.5 h-3.5 text-blue-500" />}
                displayValue={formatNumericValue(data.rain_probability_pct, 0)}
                meta={data.rain_probability_pct}
                staleMinutes={staleMinutes}
              />
            </section>

            {/* Air Quality Card */}
            <AqiGauge data={data} staleMinutes={staleMinutes} />

            {/* 24-Hour Forecast Strip */}
            <ForecastStrip
              points={data.hourly_forecast}
              staleMinutes={staleMinutes}
            />

            {/* Honesty Footnotes */}
            <footer className="rounded-xl bg-slate-100 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 p-3.5 text-xs text-slate-600 dark:text-slate-400 space-y-2">
              <p>
                Values are gridded model or forecast data, not a sensor at your
                exact point.
              </p>
              <div>
                <button
                  type="button"
                  onClick={() => setShowO2Note((v) => !v)}
                  className="inline-flex items-center gap-1 font-medium text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  Why no O₂ / CO₂?
                </button>
                {showO2Note && (
                  <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                    There is no reliable free real-time local O₂ or CO₂ sensor
                    feed worldwide. UrbanCool AI never fabricates or guesses
                    unavailable readings.
                  </p>
                )}
              </div>
            </footer>
          </>
        )}
      </div>
    </AppShell>
  )
}

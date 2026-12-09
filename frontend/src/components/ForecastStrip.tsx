import { Clock } from 'lucide-react'
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { HourlyForecastPoint } from '../types/monitor'
import { SourceBadge } from './SourceBadge'

interface ForecastStripProps {
  points: HourlyForecastPoint[]
  staleMinutes?: number | null
}

export function ForecastStrip({ points, staleMinutes }: ForecastStripProps) {
  if (points.length === 0) {
    return null
  }

  const chartData = points.map((p) => ({
    hour: p.time.slice(11, 16),
    temp:
      p.temperature_c.available && typeof p.temperature_c.value === 'number'
        ? p.temperature_c.value
        : null,
    rain:
      p.rain_probability_pct.available &&
      typeof p.rain_probability_pct.value === 'number'
        ? p.rain_probability_pct.value
        : null,
  }))

  const first = points[0].temperature_c

  return (
    <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm p-4">
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-teal-600" />
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            24-Hour Forecast
          </h2>
        </div>
        <span className="text-[11px] text-slate-500 dark:text-slate-400">
          Temp (°C) &amp; Rain probability (%)
        </span>
      </div>

      <div className="h-52 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={chartData}
            margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" opacity={0.35} />
            <XAxis
              dataKey="hour"
              tick={{ fontSize: 10 }}
              interval={3}
              stroke="#64748b"
            />
            <YAxis
              yAxisId="temp"
              tick={{ fontSize: 10 }}
              stroke="#0d9488"
              unit="°"
            />
            <YAxis
              yAxisId="rain"
              orientation="right"
              domain={[0, 100]}
              tick={{ fontSize: 10 }}
              stroke="#3b82f6"
              unit="%"
            />
            <Tooltip />
            <Bar
              yAxisId="rain"
              dataKey="rain"
              name="Rain %"
              fill="#60a5fa"
              opacity={0.45}
              radius={[2, 2, 0, 0]}
            />
            <Line
              yAxisId="temp"
              type="monotone"
              dataKey="temp"
              name="Temp °C"
              stroke="#0d9488"
              strokeWidth={2}
              dot={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      <SourceBadge
        source={first.source}
        type={first.type}
        observedAt={first.observed_at}
        staleMinutes={staleMinutes}
      />
    </section>
  )
}

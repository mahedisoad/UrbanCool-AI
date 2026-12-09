import { Wind } from 'lucide-react'
import type { MonitorResponse, Value } from '../types/monitor'
import { formatNumericValue, getAqiMeta } from '../utils/format'
import { SourceBadge } from './SourceBadge'

interface AqiGaugeProps {
  data: MonitorResponse
  staleMinutes?: number | null
}

function PollutantRow({ label, val }: { label: string; val: Value }) {
  return (
    <div className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800 last:border-b-0 text-xs">
      <span className="text-slate-600 dark:text-slate-400 font-medium">{label}</span>
      <span className="font-semibold text-slate-900 dark:text-slate-100">
        {formatNumericValue(val)}
      </span>
    </div>
  )
}

export function AqiGauge({ data, staleMinutes }: AqiGaugeProps) {
  const aqiNum =
    data.us_aqi.available && typeof data.us_aqi.value === 'number'
      ? Math.round(data.us_aqi.value)
      : null
  const meta = getAqiMeta(aqiNum)
  const pct = aqiNum !== null ? Math.min(100, Math.max(4, (aqiNum / 300) * 100)) : 0

  return (
    <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Wind className="w-4 h-4 text-teal-600" />
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Air Quality (US AQI)
          </h2>
        </div>
        <span className={`text-xs font-semibold ${meta.text}`}>
          {aqiNum !== null ? `${aqiNum} · ${meta.label}` : 'Not available'}
        </span>
      </div>

      <div className="mt-3 h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all ${meta.color}`}
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-x-6">
        <PollutantRow label="PM2.5" val={data.pm2_5} />
        <PollutantRow label="PM10" val={data.pm10} />
        <PollutantRow label="Ozone (O₃)" val={data.ozone} />
        <PollutantRow label="NO₂" val={data.no2} />
        <PollutantRow label="SO₂" val={data.so2} />
        <PollutantRow label="CO" val={data.co} />
      </div>

      <SourceBadge
        source={data.us_aqi.source}
        type={data.us_aqi.type}
        observedAt={data.us_aqi.observed_at}
        staleMinutes={staleMinutes}
      />
    </section>
  )
}

import { Info } from 'lucide-react'
import { THERMAL_SPAN_NOTE } from '../../config/greenConstants'
import type { GreenMeta } from '../../types/green'
import { SourceBadge } from '../SourceBadge'

function formatDateList(dates: string[]): string {
  if (dates.length === 0) return 'None available'
  if (dates.length <= 3) return dates.join(', ')
  return `${dates[0]} to ${dates[dates.length - 1]} (${dates.length} scenes)`
}

export function MethodInfoCard({ meta }: { meta: GreenMeta }) {
  return (
    <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm p-4 space-y-2.5 text-xs">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 font-semibold text-slate-900 dark:text-slate-100">
          <Info className="w-4 h-4 text-teal-600" />
          <span>Satellite Data &amp; Method</span>
        </div>
        {meta.cached && (
          <span className="px-2 py-0.5 rounded-full bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-200 text-[11px] font-medium">
            Cached
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-slate-600 dark:text-slate-300">
        <div className="rounded-lg bg-slate-50 dark:bg-slate-800/60 p-2.5 space-y-1">
          <div className="font-semibold text-slate-900 dark:text-slate-100">
            Sentinel-2 L2A (NDVI)
          </div>
          <div>Dates: {formatDateList(meta.image_dates.sentinel2_ndvi)}</div>
          <div>
            Mean cloud:{' '}
            {meta.cloud_percent.sentinel2_ndvi !== null
              ? `${meta.cloud_percent.sentinel2_ndvi}%`
              : 'Not available'}
            {meta.valid_pixel_percent.sentinel2_ndvi !== null &&
              ` · Valid pixels: ${meta.valid_pixel_percent.sentinel2_ndvi}%`}
          </div>
        </div>

        <div className="rounded-lg bg-slate-50 dark:bg-slate-800/60 p-2.5 space-y-1">
          <div className="font-semibold text-slate-900 dark:text-slate-100">
            Landsat C2 L2 (Surface Temp)
          </div>
          <div>Dates: {formatDateList(meta.image_dates.landsat_lst)}</div>
          <div>
            Mean cloud:{' '}
            {meta.cloud_percent.landsat_lst !== null
              ? `${meta.cloud_percent.landsat_lst}%`
              : 'Not available'}
          </div>
        </div>
      </div>

      <p className="text-[11px] text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 rounded-lg px-2.5 py-1.5">
        {THERMAL_SPAN_NOTE}
      </p>

      <div className="text-[11px] text-slate-500 dark:text-slate-400 space-y-1">
        <p>{meta.resolution_notes}</p>
        <p>
          Priority weights: NDVI {Math.round(meta.weights.ndvi * 100)}% · LST{' '}
          {Math.round(meta.weights.lst * 100)}% · Built-up{' '}
          {Math.round(meta.weights.built_up * 100)}% · Method v
          {meta.method_version}
        </p>
      </div>

      <SourceBadge
        source={meta.source}
        type={meta.type}
        observedAt={meta.generated_at}
      />
    </section>
  )
}

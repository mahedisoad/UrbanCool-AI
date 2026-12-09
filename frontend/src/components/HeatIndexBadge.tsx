import { ThermometerSun } from 'lucide-react'
import { HEAT_CATEGORY_META } from '../config/constants'
import type { Value } from '../types/monitor'
import { formatNumericValue } from '../utils/format'

interface HeatIndexBadgeProps {
  heatIndex: Value
  category: Value
  note: string | null
}

export function HeatIndexBadge({
  heatIndex,
  category,
  note,
}: HeatIndexBadgeProps) {
  const catKey =
    category.available && typeof category.value === 'string'
      ? category.value
      : 'normal'
  const meta = HEAT_CATEGORY_META[catKey] ?? HEAT_CATEGORY_META.normal

  return (
    <div className="flex flex-col items-start sm:items-end gap-1">
      <span
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${meta.className}`}
      >
        <ThermometerSun className="w-3.5 h-3.5" />
        Heat index: {formatNumericValue(heatIndex)} ({meta.label})
      </span>
      {note && (
        <span className="text-[11px] text-slate-500 dark:text-slate-400 max-w-xs sm:text-right">
          {note}
        </span>
      )}
    </div>
  )
}

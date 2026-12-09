import { DATA_TYPE_LABELS } from '../config/constants'
import type { DataType } from '../types/monitor'
import { formatObservedTime } from '../utils/format'

interface SourceBadgeProps {
  source: string
  type: DataType
  observedAt: string | null
  staleMinutes?: number | null
}

export function SourceBadge({
  source,
  type,
  observedAt,
  staleMinutes,
}: SourceBadgeProps) {
  return (
    <div className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-1 text-[11px] text-slate-500 dark:text-slate-400">
      <span>
        Source: {source} | Type: {DATA_TYPE_LABELS[type]} | Time:{' '}
        {formatObservedTime(observedAt)}
      </span>
      {staleMinutes != null && (
        <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200 font-medium">
          Stale ({staleMinutes} min old)
        </span>
      )}
    </div>
  )
}

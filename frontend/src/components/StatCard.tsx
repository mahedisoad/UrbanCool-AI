import type { ReactNode } from 'react'
import type { Value } from '../types/monitor'
import { SourceBadge } from './SourceBadge'

interface StatCardProps {
  label: string
  icon: ReactNode
  displayValue: string
  subtext?: string
  meta: Value
  staleMinutes?: number | null
}

export function StatCard({
  label,
  icon,
  displayValue,
  subtext,
  meta,
  staleMinutes,
}: StatCardProps) {
  return (
    <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm p-3.5 flex flex-col justify-between">
      <div>
        <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
          {icon}
          <span>{label}</span>
        </div>
        <div className="mt-1.5 text-lg font-bold text-slate-900 dark:text-slate-100">
          {displayValue}
        </div>
        {subtext && (
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {subtext}
          </div>
        )}
      </div>
      <SourceBadge
        source={meta.source}
        type={meta.type}
        observedAt={meta.observed_at}
        staleMinutes={staleMinutes}
      />
    </div>
  )
}

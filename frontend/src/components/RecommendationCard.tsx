import { AlertCircle, AlertTriangle, Info, ShieldAlert } from 'lucide-react'
import { SEVERITY_STYLES } from '../config/constants'
import type { Recommendation, Severity } from '../types/monitor'

const SEVERITY_ICONS: Record<Severity, typeof Info> = {
  danger: ShieldAlert,
  warning: AlertTriangle,
  caution: AlertCircle,
  info: Info,
}

export function RecommendationCard({ item }: { item: Recommendation }) {
  const style = SEVERITY_STYLES[item.severity]
  const Icon = SEVERITY_ICONS[item.severity]

  return (
    <div className={`rounded-xl border p-3.5 ${style.border} ${style.bg}`}>
      <div className="flex items-start gap-2.5">
        <Icon className="w-4 h-4 mt-0.5 shrink-0 text-slate-700 dark:text-slate-200" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${style.badge}`}
            >
              {style.label}
            </span>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {item.title}
            </h3>
            {item.trigger_value && (
              <span className="text-xs text-slate-600 dark:text-slate-400 ml-auto">
                {item.trigger_value}
              </span>
            )}
          </div>
          <p className="text-xs text-slate-700 dark:text-slate-300 mt-1 leading-relaxed">
            {item.text}
          </p>
        </div>
      </div>
    </div>
  )
}

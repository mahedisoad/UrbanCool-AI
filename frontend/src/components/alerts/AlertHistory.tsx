import { Bell, CloudRain, Flame, Wind, Zap } from 'lucide-react'
import type { AlertHistoryItem } from '../../types/alerts'

function AlertIcon({ type }: { type: string }) {
  if (type === 'rain') return <CloudRain className="w-4 h-4 text-blue-500" />
  if (type === 'storm') return <Wind className="w-4 h-4 text-amber-500" />
  if (type === 'heatwave' || type === 'extreme_heat')
    return <Flame className="w-4 h-4 text-red-500" />
  if (type === 'earthquake') return <Zap className="w-4 h-4 text-purple-500" />
  return <Bell className="w-4 h-4 text-teal-600" />
}

export function AlertHistory({ items }: { items: AlertHistoryItem[] }) {
  if (items.length === 0) {
    return (
      <p className="text-xs text-slate-500 dark:text-slate-400">
        No alerts have been sent yet.
      </p>
    )
  }

  return (
    <ul className="divide-y divide-slate-100 dark:divide-slate-800">
      {items.map((item) => (
        <li key={item.id} className="py-2.5 flex items-start gap-2.5">
          <div className="mt-0.5 shrink-0">
            <AlertIcon type={item.type} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              {item.title}
            </div>
            <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
              {item.body}
            </p>
            <div className="text-[10px] text-slate-400 mt-1">
              {item.location_name} ·{' '}
              {new Date(item.sent_at).toLocaleString()}
            </div>
          </div>
        </li>
      ))}
    </ul>
  )
}

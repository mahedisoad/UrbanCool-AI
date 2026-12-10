import { LAYER_LEGENDS } from '../../config/greenConstants'
import type { GreenLayer } from '../../types/green'

export function Legend({ activeLayer }: { activeLayer: GreenLayer }) {
  const legend = LAYER_LEGENDS[activeLayer]

  return (
    <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3">
      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 mb-2">
        {legend.title}
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1.5">
        {legend.items.map((item) => (
          <div key={item.label} className="inline-flex items-center gap-1.5 text-xs">
            <span
              className="w-3 h-3 rounded-sm border border-black/15 shrink-0"
              style={{ backgroundColor: item.color }}
              aria-hidden="true"
            />
            <span className="text-slate-700 dark:text-slate-300">{item.label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

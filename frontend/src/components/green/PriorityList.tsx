import { MapPin } from 'lucide-react'
import type { GreenCellFeature } from '../../types/green'
import { getTopPriorityZones } from '../../utils/greenLayers'

interface PriorityListProps {
  features: GreenCellFeature[]
  selectedCellId: string | null
  onSelectCell: (cell: GreenCellFeature) => void
}

export function PriorityList({
  features,
  selectedCellId,
  onSelectCell,
}: PriorityListProps) {
  const top10 = getTopPriorityZones(features, 10)

  return (
    <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm p-3.5 space-y-2.5">
      <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
        Top 10 Priority Zones
      </h2>

      {top10.length === 0 ? (
        <p className="text-xs text-slate-500">No scorable land cells in this box.</p>
      ) : (
        <ul className="space-y-1.5 max-h-80 overflow-y-auto pr-1">
          {top10.map((feat, idx) => {
            const p = feat.properties
            const isSelected = p.cell_id === selectedCellId
            return (
              <li key={p.cell_id}>
                <button
                  type="button"
                  onClick={() => onSelectCell(feat)}
                  className={`w-full text-left rounded-lg border p-2 transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-teal-500 bg-teal-50/70 dark:bg-teal-950/40'
                      : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-900 dark:text-slate-100 inline-flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-teal-600 shrink-0" />
                      #{idx + 1} · {p.cell_id}
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200 font-semibold text-[11px]">
                      {p.priority_score}
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center justify-between gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="capitalize">{p.recommendation}</span>
                    <span>
                      NDVI {p.mean_ndvi !== null ? p.mean_ndvi.toFixed(2) : 'N/A'} ·{' '}
                      {p.mean_lst_c !== null ? `${p.mean_lst_c.toFixed(1)} °C` : 'N/A'}
                    </span>
                  </div>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

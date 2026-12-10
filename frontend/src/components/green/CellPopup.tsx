import { X } from 'lucide-react'
import type { GreenCellProperties } from '../../types/green'

interface CellPopupProps {
  cell: GreenCellProperties
  onClose?: () => void
}

function ShareBar({
  label,
  value,
  color,
}: {
  label: string
  value: number
  color: string
}) {
  const pct = Math.round(value * 100)
  return (
    <div className="space-y-0.5">
      <div className="flex justify-between text-[11px]">
        <span className="text-slate-600 dark:text-slate-400">{label}</span>
        <span className="font-medium text-slate-900 dark:text-slate-100">
          {pct}%
        </span>
      </div>
      <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
        <div className={`h-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

export function CellPopup({ cell, onClose }: CellPopupProps) {
  return (
    <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm p-3.5 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
            Cell {cell.cell_id}
          </div>
          <div className="text-[11px] text-slate-500">
            {cell.center_lat.toFixed(4)}, {cell.center_lon.toFixed(4)}
          </div>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close cell details"
            className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-lg bg-slate-50 dark:bg-slate-800/70 p-2">
          <div className="text-[10px] text-slate-500">NDVI</div>
          <div className="text-xs font-bold text-slate-900 dark:text-white">
            {cell.mean_ndvi !== null ? cell.mean_ndvi.toFixed(2) : 'N/A'}
          </div>
        </div>
        <div className="rounded-lg bg-slate-50 dark:bg-slate-800/70 p-2">
          <div className="text-[10px] text-slate-500">Surface Temp</div>
          <div className="text-xs font-bold text-slate-900 dark:text-white">
            {cell.mean_lst_c !== null ? `${cell.mean_lst_c.toFixed(1)} °C` : 'N/A'}
          </div>
        </div>
        <div className="rounded-lg bg-slate-50 dark:bg-slate-800/70 p-2">
          <div className="text-[10px] text-slate-500">Priority</div>
          <div className="text-xs font-bold text-teal-600 dark:text-teal-400">
            {cell.priority_score !== null ? `${cell.priority_score}/100` : 'Water'}
          </div>
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
          Land cover shares
        </div>
        <ShareBar label="Tree" value={cell.land_cover.tree} color="bg-emerald-600" />
        <ShareBar label="Grass / shrub" value={cell.land_cover.grass} color="bg-green-400" />
        <ShareBar label="Built-up" value={cell.land_cover.built_up} color="bg-red-500" />
        <ShareBar label="Bare" value={cell.land_cover.bare} color="bg-amber-500" />
        <ShareBar label="Crop" value={cell.land_cover.crop} color="bg-yellow-400" />
        <ShareBar label="Water" value={cell.land_cover.water} color="bg-sky-500" />
      </div>

      <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
        <span className="text-slate-500">Recommendation: </span>
        <span className="font-semibold text-slate-900 dark:text-slate-100 capitalize">
          {cell.recommendation}
        </span>
      </div>
    </div>
  )
}

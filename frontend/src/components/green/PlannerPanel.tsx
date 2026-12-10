import { Download } from 'lucide-react'
import { getGreenExportUrl } from '../../api/client'
import type { GreenCellFeature } from '../../types/green'

interface PlannerPanelProps {
  jobId: string
  features: GreenCellFeature[]
  onSelectCell: (cell: GreenCellFeature) => void
}

export function PlannerPanel({
  jobId,
  features,
  onSelectCell,
}: PlannerPanelProps) {
  const sorted = features
    .slice()
    .sort(
      (a, b) =>
        (b.properties.priority_score ?? -1) -
        (a.properties.priority_score ?? -1),
    )

  return (
    <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Planner View ({features.length} cells)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Sorted by priority score (highest need first). Click any row to focus.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <a
            href={getGreenExportUrl(jobId, 'geojson')}
            download
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-medium"
          >
            <Download className="w-3.5 h-3.5" />
            Download GeoJSON
          </a>
          <a
            href={getGreenExportUrl(jobId, 'csv')}
            download
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200"
          >
            <Download className="w-3.5 h-3.5" />
            Download CSV
          </a>
        </div>
      </div>

      <div className="overflow-x-auto max-h-80 border border-slate-200 dark:border-slate-800 rounded-lg">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 sticky top-0">
            <tr>
              <th className="px-3 py-2 font-semibold">Cell</th>
              <th className="px-3 py-2 font-semibold">Priority</th>
              <th className="px-3 py-2 font-semibold">NDVI</th>
              <th className="px-3 py-2 font-semibold">LST (°C)</th>
              <th className="px-3 py-2 font-semibold">Built %</th>
              <th className="px-3 py-2 font-semibold">Recommendation</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {sorted.slice(0, 100).map((feat) => {
              const p = feat.properties
              return (
                <tr
                  key={p.cell_id}
                  onClick={() => onSelectCell(feat)}
                  className="hover:bg-teal-50/50 dark:hover:bg-slate-800/50 cursor-pointer"
                >
                  <td className="px-3 py-2 font-mono">{p.cell_id}</td>
                  <td className="px-3 py-2 font-semibold">
                    {p.priority_score !== null ? p.priority_score : '—'}
                  </td>
                  <td className="px-3 py-2">
                    {p.mean_ndvi !== null ? p.mean_ndvi.toFixed(2) : 'N/A'}
                  </td>
                  <td className="px-3 py-2">
                    {p.mean_lst_c !== null ? p.mean_lst_c.toFixed(1) : 'N/A'}
                  </td>
                  <td className="px-3 py-2">
                    {Math.round(p.land_cover.built_up * 100)}%
                  </td>
                  <td className="px-3 py-2 capitalize">{p.recommendation}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}

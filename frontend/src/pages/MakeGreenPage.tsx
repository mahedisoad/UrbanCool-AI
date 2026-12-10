import { useQuery } from '@tanstack/react-query'
import { Trees } from 'lucide-react'
import { useState } from 'react'
import {
  fetchGreenResult,
  fetchGreenStatus,
  startGreenAnalysis,
} from '../api/client'
import { AppShell } from '../components/AppShell'
import { ErrorBox } from '../components/ErrorBox'
import { CellPopup } from '../components/green/CellPopup'
import { GreenMap } from '../components/green/GreenMap'
import { LayerSwitcher } from '../components/green/LayerSwitcher'
import { Legend } from '../components/green/Legend'
import { MethodInfoCard } from '../components/green/MethodInfoCard'
import { PlannerPanel } from '../components/green/PlannerPanel'
import { PriorityList } from '../components/green/PriorityList'
import { ProgressSteps } from '../components/green/ProgressSteps'
import {
  DEFAULT_GREEN_SIZE_KM,
  GREEN_DISCLAIMER,
  GREEN_SIZE_OPTIONS_KM,
} from '../config/greenConstants'
import { useLocationContext } from '../context/LocationContext'
import type { GreenCellFeature, GreenLayer, GreenMode } from '../types/green'

export function MakeGreenPage() {
  const { location } = useLocationContext()
  const [sizeKm, setSizeKm] = useState<number>(DEFAULT_GREEN_SIZE_KM)
  const [activeLayer, setActiveLayer] = useState<GreenLayer>('green_class')
  const [mode, setMode] = useState<GreenMode>('general')
  const [jobId, setJobId] = useState<string | null>(null)
  const [startError, setStartError] = useState<string | null>(null)
  const [isStarting, setIsStarting] = useState(false)
  const [selectedCell, setSelectedCell] = useState<GreenCellFeature | null>(null)

  const statusQuery = useQuery({
    queryKey: ['green-status', jobId],
    queryFn: () => fetchGreenStatus(jobId!),
    enabled: jobId !== null,
    refetchInterval: (query) => {
      const state = query.state.data?.state
      if (state === 'done' || state === 'error') return false
      return 1500
    },
  })

  const jobDone = statusQuery.data?.state === 'done'
  const jobFailed = statusQuery.data?.state === 'error'

  const resultQuery = useQuery({
    queryKey: ['green-result', jobId],
    queryFn: () => fetchGreenResult(jobId!),
    enabled: jobId !== null && jobDone,
  })

  async function handleAnalyze() {
    setStartError(null)
    setSelectedCell(null)
    setIsStarting(true)
    try {
      const res = await startGreenAnalysis(location.lat, location.lon, sizeKm)
      setJobId(res.job_id)
    } catch (err) {
      setStartError(
        err instanceof Error ? err.message : 'Could not start analysis.',
      )
    } finally {
      setIsStarting(false)
    }
  }

  const isAnalyzing =
    isStarting ||
    (jobId !== null &&
      !jobDone &&
      !jobFailed &&
      !statusQuery.isError)

  const errorMessage =
    startError ||
    (statusQuery.isError
      ? 'Could not check analysis status.'
      : null) ||
    (jobFailed
      ? statusQuery.data?.error || 'Satellite analysis failed.'
      : null) ||
    (resultQuery.isError ? 'Could not load analysis results.' : null)

  const result = resultQuery.data ?? null

  return (
    <AppShell>
      <div className="space-y-4">
        {/* Controls Header */}
        <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Trees className="w-5 h-5 text-emerald-600" />
              <div>
                <h1 className="text-base font-bold text-slate-900 dark:text-white">
                  Make Green
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Find low-greenery, high-heat priority zones (100 m grid)
                </p>
              </div>
            </div>

            <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 bg-slate-50 dark:bg-slate-800 text-xs">
              <button
                type="button"
                onClick={() => setMode('general')}
                className={`px-3 py-1 rounded-md font-medium cursor-pointer ${
                  mode === 'general'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                General
              </button>
              <button
                type="button"
                onClick={() => setMode('planner')}
                className={`px-3 py-1 rounded-md font-medium cursor-pointer ${
                  mode === 'planner'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Planner
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-600 dark:text-slate-400 font-medium">
                Area box:
              </span>
              <div className="inline-flex gap-1">
                {GREEN_SIZE_OPTIONS_KM.map((km) => (
                  <button
                    key={km}
                    type="button"
                    onClick={() => setSizeKm(km)}
                    className={`px-2.5 py-1 rounded-md font-medium cursor-pointer ${
                      sizeKm === km
                        ? 'bg-teal-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {km} km
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => void handleAnalyze()}
              disabled={isAnalyzing}
              className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-semibold shadow-sm cursor-pointer"
            >
              {isAnalyzing ? 'Analyzing…' : 'Analyze this area'}
            </button>
          </div>
        </section>

        {isAnalyzing && (
          <ProgressSteps
            currentStep={statusQuery.data?.step ?? 'finding_images'}
            progress={statusQuery.data?.progress ?? 5}
          />
        )}

        {errorMessage && (
          <ErrorBox
            title="Satellite analysis unavailable"
            message={errorMessage}
            onRetry={() => void handleAnalyze()}
          />
        )}

        {/* Map + Side Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 space-y-3">
            {result && (
              <LayerSwitcher
                activeLayer={activeLayer}
                onChange={setActiveLayer}
              />
            )}

            <GreenMap
              lat={location.lat}
              lon={location.lon}
              sizeKm={sizeKm}
              result={result}
              activeLayer={activeLayer}
              selectedCell={selectedCell}
              onSelectCell={setSelectedCell}
            />

            {result && <Legend activeLayer={activeLayer} />}
          </div>

          <div className="space-y-3">
            {selectedCell && (
              <CellPopup
                cell={selectedCell.properties}
                onClose={() => setSelectedCell(null)}
              />
            )}

            {result ? (
              <PriorityList
                features={result.features}
                selectedCellId={selectedCell?.properties.cell_id ?? null}
                onSelectCell={setSelectedCell}
              />
            ) : (
              <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 text-xs text-slate-600 dark:text-slate-400 space-y-1.5">
                <div className="font-semibold text-slate-900 dark:text-slate-100">
                  Ready to analyze
                </div>
                <p>
                  Select an area size (1–4 km) and click{' '}
                  <strong>Analyze this area</strong> to compute Sentinel-2 NDVI,
                  Landsat surface temperature, and ESA WorldCover priority
                  zones.
                </p>
              </div>
            )}
          </div>
        </div>

        {result && mode === 'planner' && jobId && (
          <PlannerPanel
            jobId={jobId}
            features={result.features}
            onSelectCell={setSelectedCell}
          />
        )}

        {result && <MethodInfoCard meta={result.meta} />}

        <p className="rounded-xl bg-slate-100 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 p-3 text-xs text-slate-600 dark:text-slate-400">
          {GREEN_DISCLAIMER}
        </p>
      </div>
    </AppShell>
  )
}

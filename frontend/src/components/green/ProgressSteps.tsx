import { CheckCircle2, Loader2 } from 'lucide-react'
import { GREEN_STEPS } from '../../config/greenConstants'

interface ProgressStepsProps {
  currentStep: string
  progress: number
}

export function ProgressSteps({ currentStep, progress }: ProgressStepsProps) {
  const activeIdx = GREEN_STEPS.findIndex((s) => s.key === currentStep)

  return (
    <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-3">
      <div className="flex items-center justify-between text-xs font-semibold">
        <span className="text-slate-900 dark:text-slate-100">
          Analyzing satellite imagery…
        </span>
        <span className="text-teal-600">{progress}%</span>
      </div>

      <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
        <div
          className="h-full bg-teal-600 transition-all duration-300"
          style={{ width: `${Math.max(5, progress)}%` }}
        />
      </div>

      <ul className="space-y-1.5">
        {GREEN_STEPS.map((step, idx) => {
          const isDone =
            currentStep === 'done' || (activeIdx !== -1 && idx < activeIdx)
          const isCurrent = step.key === currentStep
          return (
            <li
              key={step.key}
              className={`flex items-center gap-2 text-xs ${
                isCurrent
                  ? 'text-teal-700 dark:text-teal-300 font-semibold'
                  : isDone
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-slate-400 dark:text-slate-500'
              }`}
            >
              {isDone ? (
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              ) : isCurrent ? (
                <Loader2 className="w-3.5 h-3.5 shrink-0 animate-spin" />
              ) : (
                <span className="w-3.5 h-3.5 rounded-full border border-current shrink-0" />
              )}
              <span>{step.label}</span>
              {isCurrent && (
                <span className="text-[10px] font-mono opacity-75">
                  ({step.key})
                </span>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}

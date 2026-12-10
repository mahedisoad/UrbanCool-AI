import type { ReactNode } from 'react'

interface AlertToggleRowProps {
  id: string
  label: string
  description: string
  checked: boolean
  onChange: (next: boolean) => void
  children?: ReactNode
}

export function AlertToggleRow({
  id,
  label,
  description,
  checked,
  onChange,
  children,
}: AlertToggleRowProps) {
  return (
    <div className="py-3 border-b border-slate-100 dark:border-slate-800 last:border-b-0 space-y-2">
      <div className="flex items-start justify-between gap-3">
        <label htmlFor={id} className="cursor-pointer">
          <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
            {label}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            {description}
          </div>
        </label>
        <input
          id={id}
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="h-4 w-4 accent-teal-600 cursor-pointer mt-0.5 shrink-0"
        />
      </div>
      {checked && children && <div className="pl-1">{children}</div>}
    </div>
  )
}

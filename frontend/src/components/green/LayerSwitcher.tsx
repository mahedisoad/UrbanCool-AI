import { LAYER_OPTIONS } from '../../config/greenConstants'
import type { GreenLayer } from '../../types/green'

interface LayerSwitcherProps {
  activeLayer: GreenLayer
  onChange: (layer: GreenLayer) => void
}

export function LayerSwitcher({ activeLayer, onChange }: LayerSwitcherProps) {
  return (
    <div
      role="tablist"
      aria-label="Map layers"
      className="flex flex-wrap gap-1.5"
    >
      {LAYER_OPTIONS.map((layer) => {
        const active = layer.id === activeLayer
        return (
          <button
            key={layer.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(layer.id)}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
              active
                ? 'bg-teal-600 text-white shadow-sm'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            {layer.label}
          </button>
        )
      })}
    </div>
  )
}

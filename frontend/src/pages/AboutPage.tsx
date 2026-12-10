import { ExternalLink, ShieldCheck } from 'lucide-react'
import { AppShell } from '../components/AppShell'

const DATA_SOURCES = [
  {
    name: 'Open-Meteo Weather & Geocoding',
    url: 'https://open-meteo.com/',
    type: 'Forecast model',
    frequency: 'Hourly updates (cached 10 min)',
    notes: 'Gridded weather forecast model, not a physical sensor at your exact point.',
  },
  {
    name: 'Open-Meteo Air Quality (CAMS)',
    url: 'https://open-meteo.com/en/docs/air-quality-api',
    type: 'Modeled',
    frequency: 'Hourly updates (cached 30 min)',
    notes: 'Copernicus CAMS atmospheric model; outside dense station networks values are modeled.',
  },
  {
    name: 'Microsoft Planetary Computer STAC',
    url: 'https://planetarycomputer.microsoft.com/',
    type: 'Satellite derived',
    frequency: 'Sentinel-2 (~5 days), Landsat (~8–16 days), WorldCover (annual)',
    notes: 'Cached 7 days per area/month. Sentinel-2 optical imagery is cloud-limited in monsoon season.',
  },
  {
    name: 'USGS Earthquake Hazards Program',
    url: 'https://earthquake.usgs.gov/earthquakes/feed/',
    type: 'Measured',
    frequency: 'Real-time GeoJSON feed (cached 5 min)',
    notes: 'Event notifications only (M ≥ 4.5), not earthquake prediction or early warning.',
  },
  {
    name: 'OpenStreetMap',
    url: 'https://www.openstreetmap.org/copyright',
    type: 'Map tiles',
    frequency: 'Community maintained',
    notes: 'Used for base maps and point selection.',
  },
] as const

const HONESTY_RULES = [
  'Every displayed number shows its source, unit, data type, and timestamp.',
  'No O₂ or local CO₂ readings are shown because no reliable free real-time global source exists.',
  'Missing or unavailable readings are shown as "Not available", never fabricated or guessed.',
  'Earthquake alerts are USGS event notifications, never predictions or early warning.',
  'Land surface temperature (LST, ~100 m Landsat thermal) measures surface heat, not air temperature.',
  'Make Green recommends priority zones, but planting trees never guarantees an exact temperature drop.',
  'Health and weather guidance is general information only, not medical advice.',
] as const

const LIMITATIONS = [
  'LST is surface temperature (~100 m resolution), not air temperature.',
  'Sentinel-2 optical NDVI can be cloud-limited during monsoon months.',
  'Air quality outside dense monitoring networks is modeled (CAMS).',
  'Web push cannot track background GPS; alerts check your saved location every 10 minutes.',
  'Free hosting (Render) sleeps after 15 min idle, so the first request after sleep may take 30–60 seconds.',
] as const

export function AboutPage() {
  return (
    <AppShell>
      <div className="space-y-4">
        <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm p-4 sm:p-5 space-y-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-teal-600" />
            <h1 className="text-base font-bold text-slate-900 dark:text-white">
              About UrbanCool AI
            </h1>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            UrbanCool AI is a free, worldwide environmental monitor, urban
            greening planner, and alert tool built exclusively on open data and
            free-tier services.
          </p>
        </section>

        <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm p-4 space-y-3">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Data Sources &amp; Update Frequencies
          </h2>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {DATA_SOURCES.map((src) => (
              <div key={src.name} className="py-3 first:pt-1 last:pb-1 space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-teal-600 hover:underline"
                  >
                    {src.name}
                    <ExternalLink className="w-3 h-3" />
                  </a>
                  <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-[11px] font-medium text-slate-700 dark:text-slate-300">
                    {src.type}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  Update frequency: {src.frequency}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {src.notes}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm p-4 space-y-2">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Honesty Rules
          </h2>
          <ul className="list-disc pl-4 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
            {HONESTY_RULES.map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
          </ul>
        </section>

        <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm p-4 space-y-2">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Known Limitations
          </h2>
          <ul className="list-disc pl-4 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
            {LIMITATIONS.map((lim) => (
              <li key={lim}>{lim}</li>
            ))}
          </ul>
        </section>
      </div>
    </AppShell>
  )
}

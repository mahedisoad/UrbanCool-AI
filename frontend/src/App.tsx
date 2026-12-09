import { useQuery } from '@tanstack/react-query'
import { Route, Routes } from 'react-router-dom'

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.toString() || 'http://localhost:8000'

interface HealthResponse {
  status: string
}

async function fetchHealth(): Promise<HealthResponse> {
  const res = await fetch(`${API_BASE_URL}/api/health`)
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`)
  }
  return res.json() as Promise<HealthResponse>
}

function HomePage() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['health'],
    queryFn: fetchHealth,
  })

  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-6">
      <div className="max-w-md w-full rounded-xl bg-white dark:bg-slate-900 shadow-sm border border-slate-200 dark:border-slate-800 p-6 text-center space-y-3">
        <h1 className="text-2xl font-bold text-teal-600">UrbanCool AI</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Environmental Monitor, Make Green &amp; Alerts
        </p>
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-800">
          {isLoading && <span>backend: checking...</span>}
          {isError && <span className="text-red-600">backend: unavailable</span>}
          {data && (
            <span className="text-emerald-600 dark:text-emerald-400">
              backend: {data.status}
            </span>
          )}
        </div>
      </div>
    </main>
  )
}

export default function App() {
  return (
    <Routes>
      <Route path="*" element={<HomePage />} />
    </Routes>
  )
}

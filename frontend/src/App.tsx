import { Route, Routes } from 'react-router-dom'
import { LocationProvider } from './context/LocationContext'
import { AlertsPage } from './pages/AlertsPage'
import { MakeGreenPage } from './pages/MakeGreenPage'
import { MonitorPage } from './pages/MonitorPage'
import { PlaceholderPage } from './pages/PlaceholderPage'

export default function App() {
  return (
    <LocationProvider>
      <Routes>
        <Route path="/" element={<MonitorPage />} />
        <Route path="/green" element={<MakeGreenPage />} />
        <Route path="/alerts" element={<AlertsPage />} />
        <Route
          path="/about"
          element={
            <PlaceholderPage
              title="About UrbanCool AI"
              description="Data sources, update frequencies, and honesty rules (coming in Phase 6)."
            />
          }
        />
      </Routes>
    </LocationProvider>
  )
}

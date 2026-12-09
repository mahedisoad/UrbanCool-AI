import { Route, Routes } from 'react-router-dom'
import { LocationProvider } from './context/LocationContext'
import { MonitorPage } from './pages/MonitorPage'
import { PlaceholderPage } from './pages/PlaceholderPage'

export default function App() {
  return (
    <LocationProvider>
      <Routes>
        <Route path="/" element={<MonitorPage />} />
        <Route
          path="/green"
          element={
            <PlaceholderPage
              title="Make Green"
              description="Satellite NDVI, surface temperature, and urban greening priority zones (coming in Phase 4)."
            />
          }
        />
        <Route
          path="/alerts"
          element={
            <PlaceholderPage
              title="Alerts"
              description="Web push alerts for rain, heatwaves, unhealthy air, and USGS earthquakes (coming in Phase 5)."
            />
          }
        />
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

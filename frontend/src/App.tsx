import { Route, Routes } from 'react-router-dom'
import { LocationProvider } from './context/LocationContext'
import { AboutPage } from './pages/AboutPage'
import { AlertsPage } from './pages/AlertsPage'
import { MakeGreenPage } from './pages/MakeGreenPage'
import { MonitorPage } from './pages/MonitorPage'

export default function App() {
  return (
    <LocationProvider>
      <Routes>
        <Route path="/" element={<MonitorPage />} />
        <Route path="/green" element={<MakeGreenPage />} />
        <Route path="/alerts" element={<AlertsPage />} />
        <Route path="/about" element={<AboutPage />} />
      </Routes>
    </LocationProvider>
  )
}

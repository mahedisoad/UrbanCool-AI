import L from 'leaflet'
import { useEffect } from 'react'
import {
  MapContainer,
  Marker,
  TileLayer,
  useMap,
  useMapEvents,
} from 'react-leaflet'

const pinIcon = L.divIcon({
  className: 'urbancool-map-pin',
  html: '<div style="width:14px;height:14px;border-radius:9999px;background:#0d9488;border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,0.4)"></div>',
  iconSize: [14, 14],
  iconAnchor: [7, 7],
})

interface MapPickerProps {
  lat: number
  lon: number
  onSelect: (lat: number, lon: number) => void
}

function ClickHandler({ onSelect }: { onSelect: (lat: number, lon: number) => void }) {
  useMapEvents({
    click(e) {
      onSelect(e.latlng.lat, e.latlng.lng)
    },
  })
  return null
}

function RecenterMap({ lat, lon }: { lat: number; lon: number }) {
  const map = useMap()
  useEffect(() => {
    map.setView([lat, lon])
  }, [lat, lon, map])
  return null
}

export function MapPicker({ lat, lon, onSelect }: MapPickerProps) {
  return (
    <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 h-52 w-full">
      <MapContainer
        center={[lat, lon]}
        zoom={11}
        scrollWheelZoom={false}
        className="h-full w-full z-0"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <Marker position={[lat, lon]} icon={pinIcon} />
        <ClickHandler onSelect={onSelect} />
        <RecenterMap lat={lat} lon={lon} />
      </MapContainer>
    </div>
  )
}

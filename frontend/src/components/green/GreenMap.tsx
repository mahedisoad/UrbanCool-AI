import type { PathOptions } from 'leaflet'
import { useEffect } from 'react'
import {
  GeoJSON,
  MapContainer,
  Rectangle,
  TileLayer,
  useMap,
} from 'react-leaflet'
import type {
  GreenCellFeature,
  GreenLayer,
  GreenResult,
} from '../../types/green'
import { getAnalysisBoxBounds, getCellColor } from '../../utils/greenLayers'

interface GreenMapProps {
  lat: number
  lon: number
  sizeKm: number
  result: GreenResult | null
  activeLayer: GreenLayer
  selectedCell: GreenCellFeature | null
  onSelectCell: (cell: GreenCellFeature) => void
}

function MapViewportSync({
  lat,
  lon,
  selectedCell,
}: {
  lat: number
  lon: number
  selectedCell: GreenCellFeature | null
}) {
  const map = useMap()

  useEffect(() => {
    map.setView([lat, lon], 14)
  }, [lat, lon, map])

  useEffect(() => {
    if (selectedCell) {
      map.flyTo(
        [
          selectedCell.properties.center_lat,
          selectedCell.properties.center_lon,
        ],
        16,
        { duration: 0.5 },
      )
    }
  }, [selectedCell, map])

  return null
}

export function GreenMap({
  lat,
  lon,
  sizeKm,
  result,
  activeLayer,
  selectedCell,
  onSelectCell,
}: GreenMapProps) {
  const boxBounds = getAnalysisBoxBounds(lat, lon, sizeKm)

  return (
    <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 h-80 sm:h-[420px] w-full">
      <MapContainer
        center={[lat, lon]}
        zoom={14}
        scrollWheelZoom={true}
        className="h-full w-full z-0"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <Rectangle
          bounds={boxBounds}
          pathOptions={{
            color: '#0d9488',
            weight: 2,
            fillOpacity: 0.05,
            dashArray: '6 4',
          }}
        />

        {result && (
          <GeoJSON
            key={`${result.meta.generated_at}-${activeLayer}-${selectedCell?.properties.cell_id ?? ''}`}
            data={result as unknown as GeoJSON.GeoJsonObject}
            style={(feature): PathOptions => {
              const props = feature?.properties as
                | GreenCellFeature['properties']
                | undefined
              if (!props) {
                return { fillOpacity: 0, weight: 0 }
              }
              const isSelected =
                selectedCell?.properties.cell_id === props.cell_id
              return {
                fillColor: getCellColor(props, activeLayer),
                fillOpacity: 0.65,
                color: isSelected ? '#0f172a' : '#ffffff',
                weight: isSelected ? 2.5 : 0.6,
              }
            }}
            onEachFeature={(feature, layer) => {
              layer.on('click', () => {
                onSelectCell(feature as unknown as GreenCellFeature)
              })
            }}
          />
        )}

        <MapViewportSync lat={lat} lon={lon} selectedCell={selectedCell} />
      </MapContainer>
    </div>
  )
}

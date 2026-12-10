import { MapContainer, Marker, TileLayer, Circle, useMap, useMapEvents } from 'react-leaflet'
import L from 'leaflet'
import { useEffect } from 'react'
import LocationSearch from './LocationSearch.jsx'

const markerIcon = L.divIcon({
  className: 'pin-wrap',
  html: '<span class="pin-pulse"></span><span class="pin-dot"></span>',
  iconSize: [26, 26],
  iconAnchor: [13, 13],
})

function MapClick({ onPick }) {
  useMapEvents({ click(event) { onPick([event.latlng.lat, event.latlng.lng]) } })
  return null
}

function Recenter({ position }) {
  const map = useMap()
  useEffect(() => { map.flyTo(position, Math.max(map.getZoom(), 12), { duration: 0.65 }) }, [position, map])
  return null
}

export default function MapCanvas({ position, radiusMeters, layer, onLayerChange, onPick, onResolve, onLocate, onRefresh, online }) {
  const tileUrl = layer === 'imagery'
    ? 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
    : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'
  const pointLabel = `${Math.abs(position[0]).toFixed(4)}° ${position[0] < 0 ? 'S' : 'N'}, ${Math.abs(position[1]).toFixed(4)}° ${position[1] < 0 ? 'W' : 'E'}`

  return <section className="map-panel">
    <MapContainer center={position} zoom={12} zoomControl={false} className="map">
      <TileLayer key={layer} attribution={layer === 'imagery' ? 'Tiles © Esri' : '© OpenStreetMap contributors'} url={tileUrl} maxZoom={19} />
      <MapClick onPick={onPick} />
      <Recenter position={position} />
      <Circle center={position} radius={radiusMeters} pathOptions={{ color: '#428362', weight: 1.5, fillColor: '#70a887', fillOpacity: 0.12 }} />
      <Marker position={position} icon={markerIcon} />
    </MapContainer>
    <div className="map-topbar"><LocationSearch onSelect={onResolve} /><div className="map-tools"><button className="map-tool" onClick={onLocate} title="Use my location">◎</button><button className="map-tool" onClick={onRefresh} title="Analyze this area">↻</button></div></div>
    <div className="layer-switch"><button className={layer === 'imagery' ? 'active' : ''} onClick={() => onLayerChange('imagery')}><span className="layer-thumb satellite-thumb">◩</span>Satellite</button><button className={layer === 'street' ? 'active' : ''} onClick={() => onLayerChange('street')}><span className="layer-thumb street-thumb">⌗</span>Street</button></div>
    <div className="map-coord"><span className="coord-cross">⌖</span> {pointLabel} <span className="coord-divider" /> {online ? `${radiusMeters} m AOI` : 'Offline · map unavailable'}</div>
    <div className="map-hint"><span>⌖</span> Click the map to select an area</div>
  </section>
}

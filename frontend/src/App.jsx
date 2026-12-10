import { useEffect, useState } from 'react'
import ImageryPanel from './components/ImageryPanel.jsx'
import LocationPanel from './components/LocationPanel.jsx'
import MapCanvas from './components/MapCanvas.jsx'
import TerrainReport from './components/TerrainReport.jsx'
import { useTerrainAnalysis } from './hooks/useTerrainAnalysis.js'
import './styles.css'
import './components.css'

export default function App() {
  const { position, setPosition, report, loading, error, analyze } = useTerrainAnalysis()
  const [radiusMeters, setRadiusMeters] = useState(report?.radius_m || 900)
  const [layer, setLayer] = useState('imagery')
  const [label, setLabel] = useState(report?.location || 'Nashik, Maharashtra')
  const [online, setOnline] = useState(navigator.onLine)
  const [locationError, setLocationError] = useState('')

  useEffect(() => {
    const up = () => setOnline(true)
    const down = () => setOnline(false)
    window.addEventListener('online', up)
    window.addEventListener('offline', down)
    return () => { window.removeEventListener('online', up); window.removeEventListener('offline', down) }
  }, [])

  useEffect(() => { if (report) setLabel(report.location) }, [report])

  const reportMatchesSelection = report && report.latitude === position[0] && report.longitude === position[1] && report.radius_m === radiusMeters

  const selectPoint = (point, placeLabel = '') => {
    setLocationError('')
    setPosition(point)
    setLabel(placeLabel || 'Selected map location')
    analyze(point, radiusMeters)
  }

  const locateMe = () => {
    setLocationError('')
    if (!navigator.geolocation) { setLocationError('This browser does not support location access.'); return }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => selectPoint([coords.latitude, coords.longitude], 'Current location'),
      () => setLocationError('Location access is unavailable. Search for a place or select a point on the map.'),
      { enableHighAccuracy: true, timeout: 10000 },
    )
  }

  return <main className="app-shell">
    <aside className="sidebar">
      <div className="brand-row"><div className="brand-mark"><span>t</span><i /></div><div><div className="brand-name">TerrainTel</div><div className="brand-kicker">GEOSPATIAL INTELLIGENCE</div></div></div>
      <div className="workspace-label"><span className="eyebrow">WORKSPACE</span><div className="workspace-select"><span className="workspace-icon">◈</span><span>Terrain monitoring</span></div></div>
      <LocationPanel position={position} label={label} radiusMeters={radiusMeters} onRadiusChange={setRadiusMeters} onUseMyLocation={locateMe} onAnalyze={() => analyze(position, radiusMeters)} loading={loading} online={online} />
      <ImageryPanel report={reportMatchesSelection ? report : null} />
      <TerrainReport report={reportMatchesSelection ? report : null} loading={loading} error={error || locationError} />
      <div className="sidebar-footer"><div className="demo-notice"><span>ⓘ</span><p>Rule-based RGB screening only. This prototype does not provide validated risk or object assessments.</p></div><div className="profile-row"><div className="avatar">GD</div><div><strong>Gauri Dharankar</strong><small>Analyst workspace</small></div></div></div>
    </aside>
    <MapCanvas position={position} radiusMeters={radiusMeters} layer={layer} onLayerChange={setLayer} onPick={(point) => selectPoint(point)} onResolve={selectPoint} onLocate={locateMe} onRefresh={() => analyze(position, radiusMeters)} online={online} />
  </main>
}

import { useEffect, useState } from 'react'
import {
  Circle,
  CircleMarker,
  MapContainer,
  TileLayer,
  useMap,
  useMapEvents,
} from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import './App.css'

const API = (import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8001/api').replace(/\/$/, '')

function MapPicker({ onPick }) {

  useMapEvents({
    click(event) {
      onPick([event.latlng.lat, event.latlng.lng])
    },
  })
  return null
}

function RecenterMap({ point }) {
  const map = useMap()

  useEffect(() => {
    map.flyTo(point, Math.max(map.getZoom(), 12), { duration: 0.5 })
  }, [map, point])

  return null
}

export default function App() {
  const [point, setPoint] = useState([19.9975, 73.7898])
  const [placeLabel, setPlaceLabel] = useState('Nashik, Maharashtra')
  const [placeQuery, setPlaceQuery] = useState('')
  const [matches, setMatches] = useState([])
  const [radius, setRadius] = useState(900)
  const [report, setReport] = useState(null)
  const [loading, setLoading] = useState(false)
  const [searching, setSearching] = useState(false)
  const [error, setError] = useState('')

  async function selectPoint(coords) {
    setPoint(coords)
    setReport(null)
    setMatches([])
    setError('')
    setPlaceLabel('Looking up address…')

    try {
      const params = new URLSearchParams({ lat: coords[0], lon: coords[1] })
      const response = await fetch(`${API}/geocode?${params}`)
      if (!response.ok) throw new Error('Address lookup failed')
      const result = await response.json()
      setPlaceLabel(result.label)
    } catch {
      setPlaceLabel('Selected map location')
    }
  }

  async function searchPlaces(event) {
    event.preventDefault()
    if (placeQuery.trim().length < 3) return

    setSearching(true)
    setError('')
    setMatches([])

    try {
      const response = await fetch(
        `${API}/geocode/search?q=${encodeURIComponent(placeQuery.trim())}`,
      )
      if (!response.ok) throw new Error('Place search failed')
      const results = await response.json()
      setMatches(results)
      if (results.length === 0) setError('No matching places found.')
    } catch (err) {
      setError(err.message || 'Could not search for that place.')
    } finally {
      setSearching(false)
    }
  }

  function choosePlace(place) {
    const coords = [place.latitude, place.longitude]
    setPoint(coords)
    setPlaceLabel(place.label)
    setReport(null)
    setMatches([])
    setError('')
  }

  async function analyze() {
    setLoading(true)
    setError('')
    setReport(null)

    try {
      const params = new URLSearchParams({
        lat: point[0],
        lon: point[1],
        radius_m: radius,
      })
      const response = await fetch(`${API}/analyze?${params}`)

      if (!response.ok) {
        const body = await response.json()
        throw new Error(body.detail || 'Analysis request failed')
      }

      setReport(await response.json())
    } catch (err) {
      setError(err.message || 'Could not reach the API. Is it still running?')
    } finally {
      setLoading(false)
    }
  }

  function downloadReport() {
    if (!report) return

    const blob = new Blob([JSON.stringify(report, null, 2)], {
      type: 'application/json',
    })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `terraintel-${report.report_id}.json`
    link.click()
    URL.revokeObjectURL(link.href)
  }

  return (
    <main className="app">
      <header className="hero">
        <div className="brand-mark">T</div>
        <h1>TerrainTel</h1>
        <p>Offline-First Geospatial Intelligence Platform</p>
      </header>

      <div className="content">
        <section className="map-card">
          <div className="map-heading">
            <div>
              <span className="eyebrow">AREA OF INTEREST</span>
              <h2>Select a location</h2>
            </div>
            <span className="map-hint">Click anywhere on the map</span>
          </div>

          <form className="search-form" onSubmit={searchPlaces}>
            <input
              value={placeQuery}
              onChange={(event) => setPlaceQuery(event.target.value)}
              placeholder="Search for a place, such as Nashik"
              aria-label="Search for a place"
              minLength={3}
            />
            <button className="secondary" type="submit" disabled={searching}>
              {searching ? 'Searching…' : 'Search'}
            </button>
          </form>

          {matches.length > 0 && (
            <div className="search-results">
              {matches.map((place) => (
                <button
                  type="button"
                  key={`${place.latitude}-${place.longitude}`}
                  onClick={() => choosePlace(place)}
                >
                  {place.label}
                </button>
              ))}
            </div>
          )}

          <MapContainer center={point} zoom={12} className="map">
            <TileLayer
              attribution="&copy; OpenStreetMap contributors"
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <MapPicker onPick={selectPoint} />
            <RecenterMap point={point} />
            <Circle
              center={point}
              radius={radius}
              pathOptions={{ color: '#318465', fillOpacity: 0.12 }}
            />
            <CircleMarker
              center={point}
              radius={7}
              pathOptions={{
                color: '#fff',
                weight: 3,
                fillColor: '#1f7452',
                fillOpacity: 1,
              }}
            />
          </MapContainer>

          <div className="coordinates">
            Selected coordinates: {point[0].toFixed(5)}, {point[1].toFixed(5)}
          </div>
        </section>

        <section className="panel location-panel">
          <div>
            <span className="eyebrow">LOCATION</span>
            <h2>Selected Location</h2>
            <p>{placeLabel}</p>
            <small>{point[0].toFixed(5)}, {point[1].toFixed(5)}</small>
          </div>

          <label className="radius">
            <span>
              Analysis radius <strong>{radius} m</strong>
            </span>
            <input
              type="range"
              min="250"
              max="5000"
              step="250"
              value={radius}
              onChange={(event) => {
                setRadius(Number(event.target.value))
                setReport(null)
              }}
            />
          </label>

          <button className="primary" onClick={analyze} disabled={loading}>
            {loading ? 'Analyzing area…' : 'Analyze selected area'}
          </button>
        </section>

        <section className="panel">
          <div className="section-title">
            <div>
              <span className="eyebrow">SATELLITE IMAGERY</span>
              <h2>Satellite Preview</h2>
            </div>
            <span className="status">
              {report ? 'IMAGE READY' : 'WAITING FOR ANALYSIS'}
            </span>
          </div>

          {report ? (
            <>
              <img
                className="satellite-image"
                src={report.image_data_url}
                alt={`Satellite imagery near ${placeLabel}`}
              />
              <p className="image-source">
                {report.imagery.source} · imagery preview
              </p>
            </>
          ) : (
            <div className="empty-preview">
              Run an analysis to retrieve imagery for this location.
            </div>
          )}
        </section>

        <section className="panel report-panel">
          <div className="section-title">
            <div>
              <span className="eyebrow">AUTOMATED SCREENING</span>
              <h2>TerrainTel Analysis</h2>
            </div>
            {report && (
              <button className="secondary" onClick={downloadReport}>
                Export JSON
              </button>
            )}
          </div>

          {error && <div className="error">{error}</div>}

          {report ? (
            <>
              <div className="summary">
                <div>
                  <span>Review priority</span>
                  <strong className={`priority ${report.review_priority.toLowerCase()}`}>
                    {report.review_priority}
                  </strong>
                </div>
                <div>
                  <span>Measurement quality</span>
                  <strong>{report.measurement_quality}%</strong>
                </div>
              </div>

              <div className="metrics">
                <Metric label="Brightness" value={report.metrics.mean_brightness} />
                <Metric label="Edge density" value={report.metrics.edge_density} />
                <Metric label="Green color share" value={report.metrics.green_pixel_share} />
                <Metric label="Blue color share" value={report.metrics.blue_pixel_share} />
              </div>

              <h3>Observations</h3>
              <ul>
                {report.observations.map((item) => <li key={item}>{item}</li>)}
              </ul>

              <h3>Recommendation</h3>
              <p>{report.recommendation}</p>

              <p className="disclaimer">
                {report.method_note} This is a screening prototype, not a
                validated risk assessment.
              </p>
            </>
          ) : (
            <div className="empty-report">
              Select a point on the map, then run analysis to generate a report.
            </div>
          )}
        </section>
      </div>

      <footer>TerrainTel · Academic geospatial prototype</footer>
    </main>
  )
}

function Metric({ label, value }) {
  return (
    <div className="metric">
      <span>{label}</span>
      <strong>{Number(value).toFixed(1)}%</strong>
    </div>
  )
}
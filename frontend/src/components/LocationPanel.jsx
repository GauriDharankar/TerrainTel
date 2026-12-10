const formatPoint = ([lat, lon]) => `${Math.abs(lat).toFixed(4)}° ${lat < 0 ? 'S' : 'N'}, ${Math.abs(lon).toFixed(4)}° ${lon < 0 ? 'W' : 'E'}`

export default function LocationPanel({ position, label, radiusMeters, onRadiusChange, onUseMyLocation, onAnalyze, loading, online }) {
  return <section className="location-section">
    <div className="section-top"><span className="eyebrow">AREA OF INTEREST</span><span className={`status-dot ${online ? '' : 'offline'}`} title={online ? 'Online' : 'Offline'} /></div>
    <div className="location-title">{label || 'Choose a location'}</div>
    <div className="coordinates"><span className="crosshair">⌖</span>{formatPoint(position)}</div>
    <div className="radius-control"><div><span>Area radius</span><strong>{radiusMeters >= 1000 ? `${(radiusMeters / 1000).toFixed(1)} km` : `${radiusMeters} m`}</strong></div><input aria-label="Analysis area radius" type="range" min="250" max="5000" step="250" value={radiusMeters} onChange={(event) => onRadiusChange(Number(event.target.value))} /></div>
    <div className="location-actions"><button className="secondary-button" onClick={onUseMyLocation}><span>⊙</span> My location</button><button className="primary-button" onClick={onAnalyze} disabled={loading}>{loading ? 'Analyzing…' : 'Analyze area'}</button></div>
  </section>
}

const formatPoint = ([lat, lon]) => `${Math.abs(lat).toFixed(4)}° ${lat < 0 ? 'S' : 'N'}, ${Math.abs(lon).toFixed(4)}° ${lon < 0 ? 'W' : 'E'}`

export default function LocationPanel({ position, label, radiusMeters, onRadiusChange, onUseMyLocation, onAnalyze, loading, online }) {
  return <section className="location-section">
    <div className="section-heading-line"><div><span className="eyebrow">LOCATION SELECTION</span><h2>Selected Location</h2></div><span className={`connection-badge ${online ? 'online' : 'offline'}`}><i />{online ? 'Online' : 'Offline'}</span></div>
    <div className="selected-place"><span className="crosshair">⌖</span><div><strong>{label || 'Choose a location'}</strong><small>{formatPoint(position)}</small></div></div>
    <div className="radius-control"><div><span>Analysis area radius</span><strong>{radiusMeters >= 1000 ? `${(radiusMeters / 1000).toFixed(1)} km` : `${radiusMeters} m`}</strong></div><input aria-label="Analysis area radius" type="range" min="250" max="5000" step="250" value={radiusMeters} onChange={(event) => onRadiusChange(Number(event.target.value))} /></div>
    <div className="location-actions"><button className="secondary-button" onClick={onUseMyLocation}><span>⊙</span> Use my location</button><button className="primary-button" onClick={onAnalyze} disabled={loading}>{loading ? 'Analyzing…' : 'Analyze selected area'}</button></div>
  </section>
}

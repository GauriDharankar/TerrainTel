export default function ImageryPanel({ report, loading }) {
  return <section className="imagery-section">
    <div className="section-heading-line"><div><span className="eyebrow">IMAGERY ACQUISITION</span><h2>Satellite Preview</h2></div><span className="image-status">{loading ? 'RETRIEVING…' : report ? 'IMAGE READY' : 'WAITING FOR LOCATION'}</span></div>
    {report ? <div className="image-card">
      <img src={report.image_data_url} alt={`Retrieved imagery around ${report.location}`} />
      <div className="image-caption"><span className="image-chip">{report.imagery.source.startsWith('Sentinel') ? 'S2' : 'IMG'}</span><div><strong>{report.imagery.source.split(' · ')[0]}</strong><small>{report.imagery.captured_window}{report.imagery.cloud_filter_max_percent != null ? ` · Cloud filter ≤${report.imagery.cloud_filter_max_percent}%` : ''}</small></div></div>
      {report.imagery.fallback_note && <div className="fallback-note">{report.imagery.fallback_note}</div>}
    </div> : <div className={`empty-image ${loading ? 'is-loading' : ''}`}><div className="empty-art"><span>{loading ? '◌' : '◉'}</span><i /></div><span>{loading ? 'Retrieving satellite imagery' : 'Preview will appear here'}</span><small>{loading ? 'Connecting to the imagery provider…' : 'Select a point on the map to begin'}</small></div>}
  </section>
}

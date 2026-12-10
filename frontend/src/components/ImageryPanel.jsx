export default function ImageryPanel({ report }) {
  return <section className="imagery-section">
    <div className="section-heading"><span className="eyebrow">SATELLITE IMAGERY</span><span className="live-label"><i /> {report ? 'RETRIEVED' : 'READY'}</span></div>
    {report ? <div className="image-card">
      <img src={report.image_data_url} alt={`Retrieved imagery around ${report.location}`} />
      <div className="image-caption"><span className="image-chip">{report.imagery.source.startsWith('Sentinel') ? 'S2' : 'IMG'}</span><div><strong>{report.imagery.source.split(' · ')[0]}</strong><small>{report.imagery.captured_window}{report.imagery.cloud_filter_max_percent != null ? ` · Cloud filter ≤${report.imagery.cloud_filter_max_percent}%` : ''}</small></div></div>
      {report.imagery.fallback_note && <div className="fallback-note">{report.imagery.fallback_note}</div>}
    </div> : <div className="empty-image"><div className="empty-art"><span>◉</span><i /></div><span>Imagery preview</span><small>Analyze an area to retrieve imagery</small></div>}
  </section>
}

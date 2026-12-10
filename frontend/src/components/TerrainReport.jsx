import { downloadReport } from '../services/api.js'

function Metric({ label, value, suffix = '%' }) {
  return <div className="metric"><span>{label}</span><strong>{value}<small>{suffix}</small></strong></div>
}

export default function TerrainReport({ report, loading, error }) {
  return <section className="report-section">
    <div className="section-heading"><span className="eyebrow">INTELLIGENCE SUMMARY</span>{report && <span className={`priority-pill ${report.review_priority.toLowerCase()}`}>{report.review_priority} review</span>}</div>
    {loading ? <div className="loading-card"><span className="spinner" /><div><strong>Analyzing selected area</strong><small>Retrieving imagery and measuring visual signals…</small></div></div> : report ? <>
      <div className="report-meta"><span>{report.report_id} · {report.radius_m} m AOI</span><span>{new Date(report.generated_at).toLocaleString()}</span></div>
      <div className="metric-grid"><Metric label="Mean brightness" value={report.metrics.mean_brightness} /><Metric label="Edge density" value={report.metrics.edge_density} /><Metric label="Green color proxy" value={report.metrics.green_pixel_share} /><Metric label="Blue color proxy" value={report.metrics.blue_pixel_share} /><Metric label="Image contrast" value={report.metrics.contrast} /><Metric label="Directional edges" value={report.metrics.directional_edge_share} /></div>
      <div className="quality-row"><span>Measurement quality estimate</span><strong>{report.measurement_quality}<small>/100</small></strong></div>
      <div className="quality-track"><i style={{ width: `${report.measurement_quality}%` }} /></div>
      <small className="quality-caption">Describes image signal quality, not confidence in conclusions.</small>
      <div className="feature-block"><span className="eyebrow">VISUAL FEATURES</span><div className="feature-tags">{report.surface_features.length ? report.surface_features.map((feature) => <span key={feature}>{feature}</span>) : <span className="muted-tag">No prominent cues at this scale</span>}</div></div>
      <div className="insight-card"><span className="insight-icon">✳</span><div><strong>Observations</strong>{report.observations.map((item, index) => <p key={index}>{item}</p>)}</div></div>
      <div className="recommendation"><span>↗</span><p>{report.recommendation}</p></div>
      <div className="method-note"><strong>Method</strong><p>{report.method_note}</p></div>
      <details className="limitations"><summary>Analysis limitations</summary><ul>{report.limitations.map((item) => <li key={item}>{item}</li>)}</ul></details>
      <button className="export-button" onClick={() => downloadReport(report)}><span>↓</span> Download report JSON</button>
    </> : <div className="waiting-card"><span className="waiting-icon">⌖</span><div><strong>Ready to review</strong><p>Choose a location on the map or search for a place, then analyze the selected area.</p></div></div>}
    {error && <div className="error-card"><strong>Couldn’t complete analysis</strong><span>{error}</span></div>}
  </section>
}

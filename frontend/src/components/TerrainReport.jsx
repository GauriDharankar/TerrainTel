import { downloadReport } from '../services/api.js'

function Metric({ label, value }) {
  return <div className="report-metric"><span>{label}</span><strong>{value}<small>%</small></strong></div>
}

export default function TerrainReport({ report, loading, error }) {
  return <section className="report-section">
    <div className="section-heading-line"><div><span className="eyebrow">REPORT GENERATION</span><h2>TerrainTel Analysis</h2></div>{report && <button className="export-button" onClick={() => downloadReport(report)}><span>↓</span> Export JSON</button>}</div>
    {loading ? <div className="analysis-state"><span className="spinner" /><div><strong>Building terrain report</strong><small>Retrieving imagery, calculating metrics, and preparing observations…</small></div></div> : report ? <article className="analysis-report">
      <div className="report-heading"><div><span className="report-id">{report.report_id}</span><p className="report-location"><strong>Location:</strong> {report.location}</p></div><time dateTime={report.generated_at}>{new Date(report.generated_at).toLocaleString()}</time></div>

      <section className="report-block">
        <h3>Satellite Metadata</h3>
        <dl className="metadata-list">
          <div><dt>Source</dt><dd>{report.imagery.source}</dd></div>
          <div><dt>Capture window</dt><dd>{report.imagery.captured_window}</dd></div>
          <div><dt>Cloud filter</dt><dd>{report.imagery.cloud_filter_max_percent == null ? 'Not provided by source' : `Maximum ${report.imagery.cloud_filter_max_percent}%`}</dd></div>
          <div><dt>Area radius</dt><dd>{report.radius_m >= 1000 ? `${(report.radius_m / 1000).toFixed(1)} km` : `${report.radius_m} m`}</dd></div>
        </dl>
        {report.imagery.fallback_note && <p className="report-note">{report.imagery.fallback_note}</p>}
      </section>

      <section className="report-block">
        <h3>Image Metrics</h3>
        <div className="report-metrics">
          <Metric label="Brightness" value={report.metrics.mean_brightness} />
          <Metric label="Edge Density" value={report.metrics.edge_density} />
          <Metric label="Green Color Proxy" value={report.metrics.green_pixel_share} />
          <Metric label="Blue Color Proxy" value={report.metrics.blue_pixel_share} />
          <Metric label="Contrast" value={report.metrics.contrast} />
          <Metric label="Directional Edges" value={report.metrics.directional_edge_share} />
          <Metric label="Valid Pixels" value={report.metrics.valid_pixel_share} />
        </div>
      </section>

      <div className="review-summary">
        <div><span>Review Priority</span><strong className={`priority-text ${report.review_priority.toLowerCase()}`}>{report.review_priority}</strong></div>
        <div><span>Measurement Quality</span><strong>{report.measurement_quality}%</strong><small>Image signal quality; not confidence in the conclusions.</small></div>
      </div>

      <section className="report-block narrative-block">
        <h3>Observations</h3>
        <ul>{report.observations.map((observation, index) => <li key={index}>{observation}</li>)}</ul>
        <h3>Recommendation</h3>
        <p>{report.recommendation}</p>
      </section>

      <details className="report-limitations"><summary>Method and limitations</summary>
        <p>{report.method_note}</p>
        <ul>{report.limitations.map((limitation) => <li key={limitation}>{limitation}</li>)}</ul>
      </details>
      <p className="report-disclaimer">Prototype screening only. Not a validated risk assessment, object detector, or operational recommendation.</p>
    </article> : <div className="analysis-state empty-report"><span className="empty-state-icon">⌖</span><div><strong>Select a location to generate a report</strong><small>Click the map or search for a place. The report will include source metadata, image metrics, observations, and limitations.</small></div></div>}
    {error && <div className="error-card"><strong>Couldn’t complete analysis</strong><span>{error}</span></div>}
  </section>
}

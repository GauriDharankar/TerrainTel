async function requestJson(url) {
  const response = await fetch(url)
  let body
  try { body = await response.json() } catch { body = {} }
  if (!response.ok) throw new Error(body.detail || 'TerrainTel could not complete that request.')
  return body
}

export function analyzeLocation([latitude, longitude], radiusMeters) {
  const query = new URLSearchParams({ lat: latitude, lon: longitude, radius_m: radiusMeters })
  return requestJson(`/api/analyze?${query}`)
}

export function searchLocations(query) {
  return requestJson(`/api/geocode/search?q=${encodeURIComponent(query)}`)
}

export function reverseGeocode([latitude, longitude]) {
  const query = new URLSearchParams({ lat: latitude, lon: longitude })
  return requestJson(`/api/geocode?${query}`)
}

export function downloadReport(report) {
  const { image_data_url: _embeddedImage, ...portableReport } = report
  const blob = new Blob([JSON.stringify(portableReport, null, 2)], { type: 'application/json' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = `terraintel-${report.report_id.toLowerCase()}.json`
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}

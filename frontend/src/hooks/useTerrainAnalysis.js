import { useCallback, useEffect, useRef, useState } from 'react'
import { analyzeLocation } from '../services/api.js'

const CACHE_KEY = 'terraintel.lastReport'
const INITIAL_POINT = [19.9975, 73.7898]

function readCache() {
  try {
    const cached = JSON.parse(window.localStorage.getItem(CACHE_KEY) || 'null')
    return cached?.imagery?.source && Array.isArray(cached.observations) ? cached : null
  } catch { return null }
}

export function useTerrainAnalysis() {
  const [report, setReport] = useState(readCache)
  const [position, setPosition] = useState(() => {
    const cached = readCache()
    return cached ? [cached.latitude, cached.longitude] : INITIAL_POINT
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const requestId = useRef(0)

  useEffect(() => {
    if (report) {
      try { window.localStorage.setItem(CACHE_KEY, JSON.stringify(report)) } catch { /* Storage is optional for the active session. */ }
    }
  }, [report])

  const analyze = useCallback(async (nextPoint = position, radiusMeters = 900) => {
    const currentRequest = ++requestId.current
    setPosition(nextPoint)
    setReport(null)
    setLoading(true)
    setError('')
    try {
      const nextReport = await analyzeLocation(nextPoint, radiusMeters)
      if (currentRequest === requestId.current) setReport(nextReport)
    } catch (caught) {
      if (currentRequest === requestId.current) setError(caught.message || 'Could not reach the TerrainTel API.')
    } finally {
      if (currentRequest === requestId.current) setLoading(false)
    }
  }, [position])

  return { position, setPosition, report, loading, error, analyze }
}

export { INITIAL_POINT }

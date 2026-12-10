import { useEffect, useRef, useState } from 'react'
import { searchLocations } from '../services/api.js'

const COORDINATES = /^\s*(-?\d{1,2}(?:\.\d+)?)\s*[, ]\s*(-?\d{1,3}(?:\.\d+)?)\s*$/

export default function LocationSearch({ onSelect }) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [searching, setSearching] = useState(false)
  const [error, setError] = useState('')
  const skipNextSearch = useRef(false)

  useEffect(() => {
    if (skipNextSearch.current) { skipNextSearch.current = false; return undefined }
    const trimmed = query.trim()
    if (trimmed.length < 3 || COORDINATES.test(trimmed)) { setResults([]); return undefined }
    let active = true
    const timer = window.setTimeout(async () => {
      if (active) setSearching(true)
      try {
        const matches = await searchLocations(trimmed)
        if (active) { setResults(matches); setError('') }
      } catch {
        if (active) { setResults([]); setError('Place search is unavailable. Try coordinates or choose on the map.') }
      } finally { if (active) setSearching(false) }
    }, 800)
    return () => { active = false; window.clearTimeout(timer) }
  }, [query])

  const choose = (result) => {
    onSelect([result.latitude, result.longitude], result.label)
    skipNextSearch.current = true
    setQuery(result.label.split(',').slice(0, 3).join(','))
    setResults([])
    setError('')
  }

  const submit = (event) => {
    if (event.key !== 'Enter') return
    const match = query.match(COORDINATES)
    if (match) {
      const latitude = Number(match[1])
      const longitude = Number(match[2])
      if (Math.abs(latitude) <= 85 && Math.abs(longitude) <= 180) {
        choose({ latitude, longitude, label: `${latitude.toFixed(5)}, ${longitude.toFixed(5)}` })
        return
      }
    }
    if (results[0]) choose(results[0])
    else if (!searching) setError('Choose a suggested place or enter coordinates as latitude, longitude.')
  }

  return <div className="location-search-wrap">
    <div className="map-search"><span>⌕</span><input value={query} aria-label="Search places or coordinates" placeholder="Search a place or enter coordinates" onChange={(event) => { setError(''); setQuery(event.target.value) }} onKeyDown={submit} /><kbd>↵</kbd></div>
    {(results.length > 0 || searching || error) && <div className="search-results">
      {searching && <div className="search-message">Searching places…</div>}
      {results.map((result, index) => <button key={`${result.latitude}-${result.longitude}-${index}`} onClick={() => choose(result)}><span>⌖</span><strong>{result.label.split(',').slice(0, 3).join(',')}</strong><small>{result.latitude.toFixed(4)}, {result.longitude.toFixed(4)}</small></button>)}
      {error && <div className="search-message error">{error}</div>}
    </div>}
  </div>
}

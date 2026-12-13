import { useEffect, useState } from 'react'

export type Place = { name: string; country: string; lat: number; lng: number }

type Props = {
  label: string
  query: string
  onQuery: (q: string) => void
  onPick: (p: Place) => void
  layer?: string // Photon layer filter, e.g. 'city'
  near?: { lat: number; lng: number } // rank results near the trip's city first
  off?: boolean // plain text field, no search (Notes)
}

type PhotonFeature = { geometry: { coordinates: [number, number] }; properties: Record<string, string | undefined> }

// Photon (photon.komoot.io) allows search-as-you-type; Nominatim's policy forbids it, so never swap it in here.
export default function PlaceSearch({ label, query, onQuery, onPick, layer, near, off }: Props) {
  const [results, setResults] = useState<(Place & { detail: string })[]>([])
  const [picked, setPicked] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (off || picked || query.trim().length < 2) {
      setResults([])
      return
    }
    const ctrl = new AbortController()
    const timer = setTimeout(async () => {
      const params = new URLSearchParams({ q: query.trim(), limit: '5', lang: 'en' })
      if (layer) params.set('layer', layer)
      if (near) {
        params.set('lat', String(near.lat))
        params.set('lon', String(near.lng))
      }
      try {
        const res = await fetch(`https://photon.komoot.io/api/?${params}`, { signal: ctrl.signal })
        if (!res.ok) throw new Error(String(res.status))
        const { features } = (await res.json()) as { features: PhotonFeature[] }
        setFailed(false)
        setResults(
          features.map(({ geometry, properties: p }) => ({
            name: p.name ?? query.trim(),
            country: p.country ?? '',
            lng: geometry.coordinates[0],
            lat: geometry.coordinates[1],
            detail: [p.city, p.state, p.country].filter((x) => x && x !== p.name).join(', '),
          })),
        )
      } catch (e) {
        if (!ctrl.signal.aborted) setFailed(true)
      }
    }, 350)
    return () => {
      clearTimeout(timer)
      ctrl.abort()
    }
  }, [query, layer, picked, off, near?.lat, near?.lng])

  return (
    <div>
      <label>
        {label}
        <input
          value={query}
          onChange={(e) => {
            setPicked(false)
            onQuery(e.target.value)
          }}
          autoComplete="off"
          required
        />
      </label>
      {failed && <p className="hint">Search isn't answering right now. Drop a pin instead.</p>}
      {results.length > 0 && (
        <ul className="results">
          {results.map((r, i) => (
            <li key={i}>
              <button
                type="button"
                onClick={() => {
                  setPicked(true)
                  onQuery(r.name)
                  onPick(r)
                }}
              >
                <strong>{r.name}</strong>
                {r.detail && <span>{r.detail}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

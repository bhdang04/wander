import { useEffect, useRef, useState } from 'react'
import * as maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import { supabase } from './supabase'
import { cityPins, type TripPin } from './cities'
import type { Season } from './season'

// MapLibre computes its worker URL at runtime, which Vite can't see, so hand it the bundled file.
maplibregl.setWorkerUrl(workerUrl)

// Free OpenStreetMap vector tiles, no key. Attribution is shown by MapLibre from the style.
export const MAP_STYLE = 'https://tiles.openfreemap.org/styles/positron'
export const cssVar = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim()

export function journalColors(map: maplibregl.Map) {
  map.setPaintProperty('background', 'background-color', cssVar('--paper'))
  map.setPaintProperty('water', 'fill-color', cssVar('--water'))
}

const SEASONS: Season[] = ['Winter', 'Spring', 'Summer', 'Fall']
type MapTrip = TripPin & { season: Season; year: number }

export default function WorldMap() {
  const box = useRef<HTMLDivElement>(null)
  const map = useRef<maplibregl.Map | null>(null)
  const [ready, setReady] = useState(false)
  const [trips, setTrips] = useState<MapTrip[] | null>(null)
  const [season, setSeason] = useState<Season | null>(null)
  const [year, setYear] = useState<number | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const m = new maplibregl.Map({ container: box.current!, style: MAP_STYLE, center: [10, 25], zoom: 1 })
    map.current = m
    let live = true
    m.once('load').then(() => {
      if (!live) return
      journalColors(m)
      setReady(true)
    })
    supabase
      .from('trips')
      .select('city,country,lat,lng,start_date,season,year')
      .then(({ data, error }) => {
        if (!live) return
        if (error) setError(`Couldn't load your trips: ${error.message}`)
        else setTrips(data)
      })
    return () => {
      live = false
      m.remove()
    }
  }, [])

  // Pins are links (not painted circles) so each gets a 48px tap target and keyboard focus.
  useEffect(() => {
    if (!ready || !trips) return
    const shown = trips.filter((t) => (!season || t.season === season) && (!year || t.year === year))
    const markers = cityPins(shown, new Date().toLocaleDateString('en-CA')).features.map(({ geometry, properties: p }) => {
      const a = document.createElement('a')
      a.href = `#/city/${encodeURIComponent(p.key)}`
      a.className = `pin ${p.been ? 'been' : 'want'}`
      a.setAttribute('aria-label', `${p.city}, ${p.been ? 'been' : 'want to go'}`)
      return new maplibregl.Marker({ element: a }).setLngLat(geometry.coordinates).addTo(map.current!)
    })
    // On a 375px screen the whole world doesn't fit, so frame the pins you have.
    if (markers.length) {
      const bounds = new maplibregl.LngLatBounds()
      markers.forEach((mk) => bounds.extend(mk.getLngLat()))
      map.current!.fitBounds(bounds, { padding: { top: 170, bottom: 150, left: 48, right: 48 }, maxZoom: 4, duration: 0 })
    }
    return () => markers.forEach((mk) => mk.remove())
  }, [ready, trips, season, year])

  const years = [...new Set(trips?.map((t) => t.year))].sort((a, b) => b - a)

  return (
    <div className="map-screen">
      <div ref={box} className="map" />
      <header className="map-bar">
        <div className="map-title">
          <h1>Wander</h1>
          <button className="chip" onClick={() => supabase.auth.signOut()}>Sign out</button>
        </div>
        {trips && trips.length > 0 && (
          <div className="filters" role="group" aria-label="Filter by season and year">
            {SEASONS.map((s) => (
              <button key={s} className="chip" aria-pressed={season === s} onClick={() => setSeason(season === s ? null : s)}>
                {s}
              </button>
            ))}
            <span className="sep" />
            {years.map((y) => (
              <button key={y} className="chip" aria-pressed={year === y} onClick={() => setYear(year === y ? null : y)}>
                {y}
              </button>
            ))}
          </div>
        )}
      </header>
      {error && <p role="alert" className="map-note error">{error}</p>}
      {trips?.length === 0 && <p className="map-note">No trips yet. Tap New trip to add your first city.</p>}
      <a className="btn primary fab" href="#/new">New trip</a>
    </div>
  )
}

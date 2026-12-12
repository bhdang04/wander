import { useEffect, useRef, useState } from 'react'
import * as maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import { supabase } from './supabase'
import { cityPins } from './cities'

// Free OpenStreetMap vector tiles, no key. Attribution is shown by MapLibre from the style.
export const MAP_STYLE = 'https://tiles.openfreemap.org/styles/positron'
export const cssVar = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim()

export function journalColors(map: maplibregl.Map) {
  map.setPaintProperty('background', 'background-color', cssVar('--paper'))
  map.setPaintProperty('water', 'fill-color', cssVar('--water'))
}

export default function WorldMap() {
  const box = useRef<HTMLDivElement>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const map = new maplibregl.Map({ container: box.current!, style: MAP_STYLE, center: [10, 25], zoom: 1 })
    let live = true
    Promise.all([map.once('load'), supabase.from('trips').select('city,country,lat,lng,start_date')]).then(
      ([, { data, error }]) => {
        if (!live) return
        journalColors(map)
        if (error) return setError(`Couldn't load your trips: ${error.message}`)
        map.addSource('cities', { type: 'geojson', data: cityPins(data, new Date().toLocaleDateString('en-CA')) })
        map.addLayer({
          id: 'cities',
          type: 'circle',
          source: 'cities',
          paint: {
            // Been = solid terracotta dot, Want to go = hollow ochre ring.
            'circle-radius': 8,
            'circle-color': ['case', ['get', 'been'], cssVar('--terracotta'), 'rgba(0,0,0,0)'],
            'circle-stroke-width': ['case', ['get', 'been'], 2, 3],
            'circle-stroke-color': ['case', ['get', 'been'], cssVar('--on-terracotta'), cssVar('--ochre')],
          },
        })
      },
    )
    return () => {
      live = false
      map.remove()
    }
  }, [])

  return (
    <div className="map-screen">
      <div ref={box} className="map" />
      <header className="map-bar">
        <h1>Wander</h1>
        <button className="chip" onClick={() => supabase.auth.signOut()}>Sign out</button>
      </header>
      {error && <p role="alert" className="map-error">{error}</p>}
      <a className="btn primary fab" href="#/new">New trip</a>
    </div>
  )
}

import { useEffect, useRef } from 'react'
import * as maplibregl from 'maplibre-gl'
import { MAP_STYLE, cssVar, journalColors } from './WorldMap'

// Fallback when search can't find a place: tap the map to drop a pin.
export default function PinPicker({ onPin }: { onPin: (p: { lat: number; lng: number }) => void }) {
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const map = new maplibregl.Map({ container: box.current!, style: MAP_STYLE, center: [10, 25], zoom: 1 })
    const marker = new maplibregl.Marker({ color: cssVar('--terracotta') })
    map.on('load', () => journalColors(map))
    map.on('click', (e) => {
      const { lat, lng } = e.lngLat.wrap()
      marker.setLngLat([lng, lat]).addTo(map)
      onPin({ lat, lng })
    })
    return () => map.remove()
  }, [onPin])

  return <div ref={box} className="pin-map" />
}

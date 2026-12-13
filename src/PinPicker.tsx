import { useEffect, useRef } from 'react'
import * as maplibregl from 'maplibre-gl'
import { MAP_STYLE, cssVar, journalColors } from './WorldMap'

// Fallback when search can't find a place: tap the map to drop a pin.
type Props = { onPin: (p: { lat: number; lng: number }) => void; center?: { lat: number; lng: number } }

export default function PinPicker({ onPin, center }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const lat = center?.lat
  const lng = center?.lng

  useEffect(() => {
    const here = lat !== undefined && lng !== undefined
    const map = new maplibregl.Map({
      container: box.current!,
      style: MAP_STYLE,
      center: here ? [lng, lat] : [10, 25],
      zoom: here ? 12 : 1,
    })
    const marker = new maplibregl.Marker({ color: cssVar('--terracotta') })
    map.on('load', () => journalColors(map))
    map.on('click', (e) => {
      const { lat, lng } = e.lngLat.wrap()
      marker.setLngLat([lng, lat]).addTo(map)
      onPin({ lat, lng })
    })
    return () => map.remove()
  }, [onPin, lat, lng])

  return <div ref={box} className="pin-map" />
}

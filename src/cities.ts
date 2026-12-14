export type TripPin = { city: string; country: string | null; lat: number; lng: number; start_date: string }

// Trips to the same city share one pin (and, in step 4, one city page).
export const cityKey = (t: { city: string; country: string | null }) => `${t.city}|${t.country ?? ''}`.toLowerCase()

// A city is Been once any trip there has started; a city with only future trips is Want to go.
export function cityPins(trips: TripPin[], today: string) {
  const byCity = new Map<string, TripPin & { been: boolean }>()
  for (const t of trips) {
    const been = t.start_date <= today
    const seen = byCity.get(cityKey(t))
    if (seen) seen.been ||= been
    else byCity.set(cityKey(t), { ...t, been })
  }
  return {
    type: 'FeatureCollection' as const,
    features: [...byCity].map(([key, c]) => ({
      type: 'Feature' as const,
      geometry: { type: 'Point' as const, coordinates: [c.lng, c.lat] as [number, number] },
      properties: { key, city: c.city, been: c.been },
    })),
  }
}

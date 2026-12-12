import { describe, expect, it } from 'vitest'
import { cityPins } from './cities'

const trip = (city: string, country: string | null, start_date: string) => ({ city, country, lat: 1, lng: 2, start_date })
const TODAY = '2026-12-11'

describe('cityPins', () => {
  it('groups trips to the same city into one pin, ignoring case', () => {
    const pins = cityPins([trip('Tokyo', 'Japan', '2025-07-01'), trip('tokyo', 'japan', '2026-12-27')], TODAY)
    expect(pins.features).toHaveLength(1)
  })

  it('keeps same-named cities in different countries apart', () => {
    const pins = cityPins([trip('Paris', 'France', '2025-01-01'), trip('Paris', 'United States', '2025-01-01')], TODAY)
    expect(pins.features).toHaveLength(2)
  })

  it('marks a city Been if any trip has started, else Want to go', () => {
    const pins = cityPins([
      trip('Tokyo', 'Japan', '2026-12-27'), trip('Tokyo', 'Japan', '2025-07-01'), // planned + past
      trip('Sydney', 'Australia', '2027-01-10'), // planned only
      trip('Seoul', 'South Korea', TODAY), // starts today
    ], TODAY)
    const been = Object.fromEntries(pins.features.map((f) => [f.properties.city, f.properties.been]))
    expect(been).toEqual({ Tokyo: true, Sydney: false, Seoul: true })
  })
})

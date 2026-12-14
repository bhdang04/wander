import { describe, expect, it } from 'vitest'
import type { Entry } from './entries'
import { lastTime } from './lastTime'

let n = 0
const entry = (e: Partial<Entry>): Entry => ({
  id: String(n++), trip_id: 't1', type: 'food', name: 'x', lat: null, lng: null, status: 'been', rating: null,
  note: null, price: null, url: null, description: null, created_at: '2026-01-01', ...e,
})

describe('lastTime', () => {
  it('keeps only 4-5 star Been places, best first', () => {
    const r = lastTime([
      entry({ name: 'Four', rating: 4 }),
      entry({ name: 'Three', rating: 3 }),
      entry({ name: 'Unrated' }),
      entry({ name: 'Five', rating: 5 }),
    ])
    expect(r.loved.map((e) => e.name)).toEqual(['Five', 'Four'])
  })

  it('drops a Want-to-go place once it was logged as Been, ignoring case and spaces', () => {
    const r = lastTime([
      entry({ name: 'Ichiran', status: 'want', trip_id: 't1' }),
      entry({ name: ' ichiran ', status: 'been', trip_id: 't2' }),
      entry({ name: 'Sushi Dai', status: 'want' }),
    ])
    expect(r.stillWant.map((e) => e.name)).toEqual(['Sushi Dai'])
  })

  it('collects Note entries and never lists them as loved places', () => {
    const r = lastTime([entry({ type: 'note', name: 'Get a Suica card', rating: null }), entry({ name: 'Bar', type: 'bar', rating: 5 })])
    expect(r.notes.map((e) => e.name)).toEqual(['Get a Suica card'])
    expect(r.loved.map((e) => e.name)).toEqual(['Bar'])
  })
})

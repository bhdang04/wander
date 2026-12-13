// Order here is the order groups appear on the trip page.
export const ENTRY_TYPES = [
  ['food', 'Food'],
  ['drink', 'Drink'],
  ['dessert', 'Dessert'],
  ['bar', 'Bar/Club'],
  ['activity', 'Activity'],
  ['stay', 'Stay'],
  ['note', 'Note'],
] as const

export type EntryType = (typeof ENTRY_TYPES)[number][0]

export type Entry = {
  id: string
  trip_id: string
  type: EntryType
  name: string
  lat: number | null
  lng: number | null
  status: 'been' | 'want'
  rating: number | null
  note: string | null
  price: string | null
  url: string | null
  description: string | null
  created_at: string
}

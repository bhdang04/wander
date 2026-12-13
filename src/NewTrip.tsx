import { useState, type FormEvent } from 'react'
import { supabase } from './supabase'
import PlaceSearch, { type Place } from './PlaceSearch'
import PinPicker from './PinPicker'
import { seasonOf, tripTitle } from './season'

export default function NewTrip() {
  const [query, setQuery] = useState('')
  const [place, setPlace] = useState<Place | null>(null)
  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(null)
  const [pinMode, setPinMode] = useState(false)
  const [start, setStart] = useState('')
  const [end, setEnd] = useState('')
  const [title, setTitle] = useState('')
  const [titleEdited, setTitleEdited] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  // A searched city wins; otherwise a dropped pin plus the typed name.
  const city: Place | null = place ?? (pin && query.trim() ? { name: query.trim(), country: '', ...pin } : null)
  const shownTitle = titleEdited ? title : city && start ? tripTitle(city.name, start, city.lat) : ''

  async function save(e: FormEvent) {
    e.preventDefault()
    if (!city) return setError('Pick a city from the list, or type its name and drop a pin.')
    if (end < start) return setError('The end date is before the start date.')
    setBusy(true)
    setError('')
    const { data, error } = await supabase
      .from('trips')
      .insert({
      city: city.name,
      country: city.country || null,
      lat: city.lat,
      lng: city.lng,
      start_date: start,
      end_date: end,
      season: seasonOf(start, city.lat),
      year: Number(start.slice(0, 4)),
      title: shownTitle.trim(),
      })
      .select('id')
      .single()
    setBusy(false)
    if (error) return setError(error.message)
    location.hash = `#/trip/${data.id}`
  }

  return (
    <main className="page">
      <a className="back" href="#/">← Map</a>
      <h1>New trip</h1>
      <form onSubmit={save} className="stack">
        <PlaceSearch
          label="City"
          layer="city"
          query={query}
          onQuery={(q) => {
            setQuery(q)
            setPlace(null)
          }}
          onPick={setPlace}
        />
        {!place && (
          <button type="button" className="link" onClick={() => setPinMode(!pinMode)}>
            {pinMode ? 'Hide map' : "Can't find it? Drop a pin"}
          </button>
        )}
        {pinMode && !place && (
          <>
            <p className="hint">Type the city name above, then tap the map where it is.</p>
            <PinPicker onPin={setPin} />
          </>
        )}
        <div className="row">
          <label>
            Start
            <input type="date" required value={start} onChange={(e) => setStart(e.target.value)} />
          </label>
          <label>
            End
            <input type="date" required min={start} value={end} onChange={(e) => setEnd(e.target.value)} />
          </label>
        </div>
        <label>
          Title
          <input
            required
            value={shownTitle}
            placeholder="Fills in from city and dates"
            onChange={(e) => {
              setTitle(e.target.value)
              setTitleEdited(true)
            }}
          />
        </label>
        {city && start && (
          <p className="hint">
            {[city.name, city.country].filter(Boolean).join(', ')} · {seasonOf(start, city.lat)}
          </p>
        )}
        {error && <p role="alert" className="error">{error}</p>}
        <button className="btn primary" disabled={busy}>{busy ? 'Saving…' : 'Save trip'}</button>
      </form>
    </main>
  )
}

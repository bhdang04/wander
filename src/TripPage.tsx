import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabase'
import { ENTRY_TYPES, type Entry } from './entries'
import QuickAdd from './QuickAdd'
import { cityKey } from './cities'

type Trip = {
  id: string
  city: string
  country: string | null
  lat: number
  lng: number
  start_date: string
  end_date: string
  season: string
  title: string
}

export const fmtDate = (d: string) =>
  new Date(`${d}T00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })

export default function TripPage({ id }: { id: string }) {
  const [trip, setTrip] = useState<Trip | null>()
  const [entries, setEntries] = useState<Entry[]>([])
  const [adding, setAdding] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    const [t, e] = await Promise.all([
      supabase.from('trips').select('id,city,country,lat,lng,start_date,end_date,season,title').eq('id', id).maybeSingle(),
      supabase.from('entries').select('*').eq('trip_id', id).order('created_at'),
    ])
    const failed = t.error ?? e.error
    if (failed) return setError(failed.message)
    setTrip(t.data)
    setEntries(e.data ?? [])
  }, [id])

  useEffect(() => {
    load()
  }, [load])

  async function update(entry: Entry, change: Partial<Entry>) {
    const { error } = await supabase.from('entries').update(change).eq('id', entry.id)
    if (error) return setError(error.message)
    setEntries((list) => list.map((x) => (x.id === entry.id ? { ...x, ...change } : x)))
  }

  if (!trip) {
    if (trip === undefined && !error) return null
    return (
      <main className="page">
        <a className="back" href="#/">← Map</a>
        <h1>Trip not found</h1>
        {error && <p role="alert" className="error">{error}</p>}
      </main>
    )
  }

  const planned = trip.start_date > new Date().toLocaleDateString('en-CA')

  return (
    <main className="page has-fab">
      <a className="back" href={`#/city/${encodeURIComponent(cityKey(trip))}`}>← {trip.city}</a>
      <header>
        <h1>{trip.title}</h1>
        <p className="meta">
          {[trip.city, trip.country].filter(Boolean).join(', ')} · {fmtDate(trip.start_date)} – {fmtDate(trip.end_date)} ·{' '}
          {trip.season}
          {planned && ' · Planned'}
        </p>
      </header>
      {error && <p role="alert" className="error">{error}</p>}
      {entries.length === 0 && <p className="hint">Nothing logged yet. Tap Add to log a place.</p>}
      {ENTRY_TYPES.map(([type, label]) => {
        const list = entries.filter((e) => e.type === type)
        return (
          list.length > 0 && (
            <section key={type}>
              <h2>{label}</h2>
              <ul className="entries">
                {list.map((e) => (
                  <EntryRow key={e.id} entry={e} onChange={(c) => update(e, c)} />
                ))}
              </ul>
            </section>
          )
        )
      })}
      <button className="btn primary fab" onClick={() => setAdding(true)}>Add</button>
      {adding && (
        <QuickAdd
          trip={trip}
          onClose={() => setAdding(false)}
          onSaved={() => {
            setAdding(false)
            load()
          }}
        />
      )}
    </main>
  )
}

function EntryRow({ entry: e, onChange }: { entry: Entry; onChange: (c: Partial<Entry>) => void }) {
  return (
    <li className="entry">
      <div className="entry-head">
        <strong>{e.name}</strong>
        {e.status === 'want' && <span className="badge">Want to go</span>}
      </div>
      {e.note && <p>{e.note}</p>}
      {e.type !== 'note' &&
        (e.status === 'been' ? (
          <div className="stars" role="group" aria-label={`Rating for ${e.name}`}>
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                className={n <= (e.rating ?? 0) ? 'on' : ''}
                aria-label={`${n} star${n > 1 ? 's' : ''}`}
                aria-pressed={e.rating === n}
                onClick={() => onChange({ rating: n })}
              >
                ★
              </button>
            ))}
          </div>
        ) : (
          <button type="button" className="link" onClick={() => onChange({ status: 'been' })}>
            Mark as been
          </button>
        ))}
      {(e.price || e.url) && (
        <p className="meta">
          {e.price}
          {e.price && e.url && ' · '}
          {/* The DB already rejects non-http links; checked again here before it becomes an href. */}
          {e.url && /^https?:\/\//i.test(e.url) && (
            <a href={e.url} target="_blank" rel="noopener noreferrer">Link</a>
          )}
        </p>
      )}
      {e.description && <p className="description">{e.description}</p>}
    </li>
  )
}

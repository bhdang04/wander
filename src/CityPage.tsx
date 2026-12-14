import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import { cityKey } from './cities'
import type { Entry } from './entries'
import { lastTime } from './lastTime'
import { fmtDate } from './TripPage'

type Trip = { id: string; city: string; country: string | null; start_date: string; end_date: string; season: string; title: string }

export default function CityPage({ cityKey: key }: { cityKey: string }) {
  const [trips, setTrips] = useState<Trip[] | null>(null)
  const [entries, setEntries] = useState<Entry[]>([])
  const [error, setError] = useState('')

  useEffect(() => {
    ;(async () => {
      // shortcut: loads all trips and filters by city here; fine for one person's log, filter in SQL if it ever gets slow.
      const t = await supabase
        .from('trips')
        .select('id,city,country,start_date,end_date,season,title')
        .order('start_date', { ascending: false })
      if (t.error) return setError(t.error.message)
      const here = t.data.filter((x) => cityKey(x) === key)
      setTrips(here)
      if (here.length === 0) return
      const e = await supabase
        .from('entries')
        .select('*')
        .in('trip_id', here.map((x) => x.id))
        .order('created_at', { ascending: false })
      if (e.error) return setError(e.error.message)
      setEntries(e.data)
    })()
  }, [key])

  if (!trips?.length) {
    if (!trips && !error) return null
    return (
      <main className="page">
        <a className="back" href="#/">← Map</a>
        <h1>City not found</h1>
        {error && <p role="alert" className="error">{error}</p>}
      </main>
    )
  }

  const today = new Date().toLocaleDateString('en-CA')
  const titles = Object.fromEntries(trips.map((t) => [t.id, t.title]))
  const { loved, stillWant, notes } = lastTime(entries)

  return (
    <main className="page">
      <a className="back" href="#/">← Map</a>
      <header>
        <h1>{trips[0].city}</h1>
        <p className="meta">
          {trips[0].country && `${trips[0].country} · `}
          {trips.length} {trips.length === 1 ? 'trip' : 'trips'}
        </p>
      </header>
      {error && <p role="alert" className="error">{error}</p>}

      <section>
        <h2>Trips</h2>
        <ul className="entries">
          {trips.map((t) => (
            <li key={t.id}>
              <a className="trip-link" href={`#/trip/${t.id}`}>
                <strong>{t.title}</strong>
                <span className="meta">
                  {fmtDate(t.start_date)} – {fmtDate(t.end_date)} · {t.season}
                  {t.start_date > today && ' · Planned'}
                </span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section className="panel" aria-labelledby="last-time">
        <h2 id="last-time">Last time</h2>
        {loved.length + stillWant.length + notes.length === 0 && (
          <p className="hint">Rate places 4–5 stars, save Want-to-go spots or add Notes, and they'll show up here.</p>
        )}
        <Recap title="Loved it" list={loved} titles={titles} stars />
        <Recap title="Still want to go" list={stillWant} titles={titles} />
        <Recap title="Notes" list={notes} titles={titles} />
      </section>
    </main>
  )
}

type RecapProps = { title: string; list: Entry[]; titles: Record<string, string>; stars?: boolean }

function Recap({ title, list, titles, stars }: RecapProps) {
  if (list.length === 0) return null
  return (
    <div>
      <h3>{title}</h3>
      <ul className="entries">
        {list.map((e) => (
          <li key={e.id} className="entry">
            <div className="entry-head">
              <strong>{e.name}</strong>
              {stars && <span className="rating" aria-label={`${e.rating} stars`}>{'★'.repeat(e.rating!)}</span>}
            </div>
            {e.note && <p>{e.note}</p>}
            <span className="meta">{titles[e.trip_id]}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

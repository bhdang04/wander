import { useEffect, useRef, useState, type FormEvent } from 'react'
import { supabase } from './supabase'
import { ENTRY_TYPES, type EntryType } from './entries'
import PlaceSearch, { type Place } from './PlaceSearch'
import PinPicker from './PinPicker'

type Props = {
  trip: { id: string; lat: number; lng: number }
  onClose: () => void
  onSaved: () => void
}

export default function QuickAdd({ trip, onClose, onSaved }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [type, setType] = useState<EntryType>('food')
  const [name, setName] = useState('')
  const [place, setPlace] = useState<Place | null>(null)
  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(null)
  const [want, setWant] = useState(false)
  const [more, setMore] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const isNote = type === 'note'

  useEffect(() => {
    const d = dialog.current!
    if (!d.open) d.showModal()
    d.querySelector('input')?.focus() // jump to the name field: it's the only one you must fill
  }, [])

  async function save(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault()
    const form = new FormData(ev.currentTarget)
    const text = (k: string) => String(form.get(k) ?? '').trim() || null
    const spot = isNote ? null : (place ?? pin)
    setBusy(true)
    setError('')
    const { error } = await supabase.from('entries').insert({
      trip_id: trip.id,
      type,
      name: name.trim(),
      lat: spot?.lat ?? null,
      lng: spot?.lng ?? null,
      status: want && !isNote ? 'want' : 'been',
      note: text('note'),
      price: text('price'),
      url: text('url'),
      description: text('description'),
    })
    setBusy(false)
    if (error) return setError(error.message)
    onSaved()
  }

  return (
    <dialog ref={dialog} className="sheet" aria-label="Add to this trip" onClose={onClose}>
      <form onSubmit={save} className="stack">
        <div className="chips" role="group" aria-label="Type">
          {ENTRY_TYPES.map(([value, label]) => (
            <button key={value} type="button" className="chip" aria-pressed={type === value} onClick={() => setType(value)}>
              {label}
            </button>
          ))}
        </div>
        <PlaceSearch
          label={isNote ? 'Note' : 'Name'}
          query={name}
          onQuery={(q) => {
            setName(q)
            setPlace(null)
          }}
          onPick={setPlace}
          near={trip}
          off={isNote}
        />
        {!isNote && (
          <>
            <label>
              Note
              <input name="note" maxLength={200} placeholder="Optional, one line" />
            </label>
            <label className="switch">
              <input type="checkbox" role="switch" checked={want} onChange={(e) => setWant(e.target.checked)} />
              Want to go
            </label>
          </>
        )}
        <details onToggle={(e) => setMore(e.currentTarget.open)}>
          <summary>More details</summary>
          <div className="stack">
            <label>
              Price
              <input name="price" maxLength={50} placeholder="e.g. ¥1,200 or $$" />
            </label>
            <label>
              Link
              <input name="url" type="url" pattern="https?://.+" placeholder="https://" />
            </label>
            <label>
              Description
              <textarea name="description" rows={4} />
            </label>
            {/* Mounted only when open: MapLibre can't size itself inside a closed <details>. */}
            {more && !isNote && (
              <>
                <p className="hint">Not in search? Tap the map to drop a pin.</p>
                <PinPicker onPin={setPin} center={trip} />
              </>
            )}
          </div>
        </details>
        {error && <p role="alert" className="error">{error}</p>}
        <div className="row">
          <button type="button" className="btn" onClick={() => dialog.current?.close()}>Cancel</button>
          <button className="btn primary" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
        </div>
      </form>
    </dialog>
  )
}

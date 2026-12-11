// Real RLS check against your Supabase project. Needs .env.local + .env.test.local (see .env.example).
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { loadEnv } from 'vite'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

const env = loadEnv('test', '.', '')
const ready = ['VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY', 'TEST_A_EMAIL', 'TEST_A_PASSWORD', 'TEST_B_EMAIL', 'TEST_B_PASSWORD']
  .every((k) => env[k])

const client = () =>
  createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

async function signIn(email: string, password: string) {
  const c = client()
  const { data, error } = await c.auth.signInWithPassword({ email, password })
  if (error) throw error
  return { c, id: data.user.id }
}

const trip = {
  city: 'RLS Test City', country: 'Nowhere', lat: 1, lng: 2,
  start_date: '2026-01-01', end_date: '2026-01-02', season: 'Winter', year: 2026, title: 'RLS test trip',
}

describe.skipIf(!ready)('RLS: user B cannot read or write user A rows', () => {
  let a: { c: SupabaseClient; id: string }
  let b: { c: SupabaseClient; id: string }
  let tripId: string
  let entryId: string
  let bTripId: string | undefined

  beforeAll(async () => {
    a = await signIn(env.TEST_A_EMAIL, env.TEST_A_PASSWORD)
    b = await signIn(env.TEST_B_EMAIL, env.TEST_B_PASSWORD)
    const t = await a.c.from('trips').insert(trip).select().single()
    if (t.error) throw t.error
    tripId = t.data.id
    const e = await a.c.from('entries').insert({ trip_id: tripId, type: 'food', name: 'RLS test entry' }).select().single()
    if (e.error) throw e.error
    entryId = e.data.id
  })

  afterAll(async () => {
    if (tripId) await a.c.from('trips').delete().eq('id', tripId) // entries cascade
    if (bTripId) await b.c.from('trips').delete().eq('id', bTripId)
  })

  it('A can read its own rows (sanity check)', async () => {
    expect((await a.c.from('trips').select().eq('id', tripId)).data).toHaveLength(1)
    expect((await a.c.from('entries').select().eq('id', entryId)).data).toHaveLength(1)
  })

  it('B cannot read A trips or entries', async () => {
    expect((await b.c.from('trips').select().eq('id', tripId)).data).toEqual([])
    expect((await b.c.from('entries').select().eq('id', entryId)).data).toEqual([])
    expect((await b.c.from('entries').select().eq('trip_id', tripId)).data).toEqual([])
  })

  it('a logged-out client cannot read anything', async () => {
    const { data } = await client().from('trips').select()
    expect(data ?? []).toEqual([])
  })

  it('B cannot update A rows', async () => {
    await b.c.from('trips').update({ title: 'hacked' }).eq('id', tripId)
    await b.c.from('entries').update({ name: 'hacked' }).eq('id', entryId)
    expect((await a.c.from('trips').select('title').eq('id', tripId).single()).data?.title).toBe('RLS test trip')
    expect((await a.c.from('entries').select('name').eq('id', entryId).single()).data?.name).toBe('RLS test entry')
  })

  it('B cannot delete A rows', async () => {
    await b.c.from('entries').delete().eq('id', entryId)
    await b.c.from('trips').delete().eq('id', tripId)
    expect((await a.c.from('trips').select().eq('id', tripId)).data).toHaveLength(1)
    expect((await a.c.from('entries').select().eq('id', entryId)).data).toHaveLength(1)
  })

  it('B cannot insert a row owned by A', async () => {
    const { error } = await b.c.from('trips').insert({ ...trip, user_id: a.id })
    expect(error).not.toBeNull()
  })

  it('B cannot attach an entry to A trip, by insert or by moving its own entry', async () => {
    const ins = await b.c.from('entries').insert({ trip_id: tripId, type: 'food', name: 'sneaky' })
    expect(ins.error).not.toBeNull()

    const t = await b.c.from('trips').insert(trip).select().single()
    bTripId = t.data!.id
    const e = await b.c.from('entries').insert({ trip_id: bTripId, type: 'food', name: 'mine' }).select().single()
    const move = await b.c.from('entries').update({ trip_id: tripId }).eq('id', e.data!.id)
    expect(move.error).not.toBeNull()
  })

  it('B cannot hand its own trip over to A', async () => {
    const { error } = await b.c.from('trips').update({ user_id: a.id }).eq('id', bTripId!)
    expect(error).not.toBeNull()
  })

  it('rejects javascript: links', async () => {
    const { error } = await a.c.from('entries').insert({ trip_id: tripId, type: 'food', name: 'x', url: 'javascript:alert(1)' })
    expect(error).not.toBeNull()
  })
})

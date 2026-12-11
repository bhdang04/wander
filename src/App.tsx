import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './supabase'
import Login from './Login'

export default function App() {
  // undefined = still checking, null = logged out
  const [session, setSession] = useState<Session | null | undefined>(undefined)

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  if (session === undefined) return null
  if (!session) return <Login />

  // Placeholder until the map lands in step 2.
  return (
    <main className="page">
      <h1>Wander</h1>
      <p>Signed in as {session.user.email}.</p>
      <button className="btn" onClick={() => supabase.auth.signOut()}>Sign out</button>
    </main>
  )
}

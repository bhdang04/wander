import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './supabase'
import Login from './Login'
import WorldMap from './WorldMap'
import NewTrip from './NewTrip'
import TripPage from './TripPage'
import CityPage from './CityPage'

export default function App() {
  // undefined = still checking, null = logged out
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  const [route, setRoute] = useState(location.hash)

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s))
    const sync = () => setRoute(location.hash)
    addEventListener('hashchange', sync)
    return () => {
      data.subscription.unsubscribe()
      removeEventListener('hashchange', sync)
    }
  }, [])

  if (session === undefined) return null
  if (!session) return <Login />
  if (route === '#/new') return <NewTrip />
  const tripId = route.match(/^#\/trip\/([\w-]+)$/)?.[1]
  if (tripId) return <TripPage key={tripId} id={tripId} />
  const city = route.match(/^#\/city\/(.+)$/)?.[1]
  if (city) return <CityPage key={city} cityKey={decodeURIComponent(city)} />
  return <WorldMap />
}

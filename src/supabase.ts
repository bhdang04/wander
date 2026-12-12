import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY
if (!url || !key) throw new Error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY in .env.local')

// Admin keys bypass RLS: refuse to start rather than ship one to the browser.
const jwtRole = key.startsWith('eyJ')
  ? JSON.parse(atob(key.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).role
  : null
if (key.startsWith('sb_secret_') || jwtRole === 'service_role') {
  throw new Error('VITE_SUPABASE_ANON_KEY is an admin key. Use the anon / publishable key.')
}

// PKCE returns ?code= instead of #tokens, so OAuth can't collide with the #/ routes.
export const supabase = createClient(url, key, { auth: { flowType: 'pkce' } })

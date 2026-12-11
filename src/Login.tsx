import { useState, type FormEvent } from 'react'
import { supabase } from './supabase'

export default function Login() {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function google() {
    setError('')
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: location.origin },
    })
    if (error) setError(error.message)
  }

  async function emailLogin(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    setBusy(true)
    setError('')
    const { error } = await supabase.auth.signInWithPassword({
      email: String(form.get('email')),
      password: String(form.get('password')),
    })
    setBusy(false)
    if (error) setError(error.message)
  }

  return (
    <main className="page login">
      <h1>Wander</h1>
      <p className="tagline">Every city, every bite, every bar.</p>
      <button className="btn" type="button" onClick={google}>Continue with Google</button>
      <div className="divider">or</div>
      <form onSubmit={emailLogin}>
        <label>
          Email
          <input name="email" type="email" autoComplete="email" required />
        </label>
        <label>
          Password
          <input name="password" type="password" autoComplete="current-password" required />
        </label>
        {error && <p role="alert" className="error">{error}</p>}
        <button className="btn primary" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </main>
  )
}

'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useData } from '../components/AppShell.jsx'
import { api, isDemo } from '../lib/api.js'

/**
 * Opened from the password-reset email (Supabase signs the user in for this purpose),
 * or by a signed-in user who wants to change their password.
 */
export default function ResetPassword() {
  const { user } = useData()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const [linkError, setLinkError] = useState('')

  // Supabase puts problems such as an expired link in the URL hash.
  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.slice(1))
    const desc = hash.get('error_description')
    if (desc) setLinkError(desc.replace(/\+/g, ' '))
  }, [])

  async function submit(e) {
    e.preventDefault()
    setError('')
    if (password.length < 6) return setError('Password must be at least 6 characters.')
    if (password !== confirm) return setError('The two passwords don’t match.')
    setBusy(true)
    try {
      await api.updatePassword(password)
      setDone(true)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  let body
  if (isDemo) {
    body = <p className="muted">Passwords aren’t used in demo mode.</p>
  } else if (user === undefined) {
    body = <div className="spinner" aria-label="Loading" />
  } else if (done) {
    body = (
      <div className="stack">
        <div className="alert success">Your password has been updated.</div>
        <Link className="btn primary" href="/">Go to dashboard</Link>
      </div>
    )
  } else if (!user) {
    body = (
      <div className="stack">
        <div className="alert error" role="alert">
          {linkError ? linkError.replace(/\.?$/, '.') : 'This reset link is invalid or has expired.'} Request a new one from the sign-in page.
        </div>
        <Link className="btn primary" href="/">Back to sign in</Link>
      </div>
    )
  } else {
    body = (
      <form className="stack" onSubmit={submit} noValidate>
        <p className="muted small">Signed in as {user.email}. Choose a new password.</p>
        <label className="field">
          <span>New password</span>
          <input type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={6} autoFocus />
        </label>
        <label className="field">
          <span>Confirm new password</span>
          <input type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} minLength={6} />
        </label>
        {error && <div className="alert error" role="alert">{error}</div>}
        <button className="btn primary" type="submit" disabled={busy}>
          {busy ? 'Saving…' : 'Save new password'}
        </button>
        <Link className="btn ghost" href="/">Cancel</Link>
      </form>
    )
  }

  return (
    <div className="auth-wrap">
      <div className="auth-card card">
        <div className="auth-brand">
          <img src="/favicon.svg" alt="" width="48" height="48" />
          <h1>Set a new password</h1>
        </div>
        {body}
      </div>
    </div>
  )
}

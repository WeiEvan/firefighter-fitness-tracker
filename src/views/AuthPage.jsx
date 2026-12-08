'use client'

import { useState } from 'react'
import { api, isDemo } from '../lib/api.js'

export default function AuthPage() {
  const [mode, setMode] = useState('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  async function submit(e) {
    e.preventDefault()
    setError('')
    setMessage('')
    if (!/^\S+@\S+\.\S+$/.test(email)) return setError('Enter a valid email address.')
    if (password.length < 6) return setError('Password must be at least 6 characters.')
    setBusy(true)
    try {
      if (mode === 'signup') {
        const { needsConfirmation } = await api.signUp(email, password)
        if (needsConfirmation) {
          setMessage('Account created. Check your email to confirm it, then sign in.')
          setMode('signin')
        }
      } else {
        await api.signIn(email, password)
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function startDemo(withSampleData) {
    setBusy(true)
    await api.startDemo({ withSampleData })
  }

  return (
    <div className="auth-wrap">
      <div className="auth-card card">
        <div className="auth-brand">
          <img src="/favicon.svg" alt="" width="48" height="48" />
          <h1>Firefighter Fitness Tracker</h1>
          <p className="muted">
            Log your two-mile run, push-ups, pull-ups and plank, set your own targets, and see which
            area to train next.
          </p>
        </div>

        {isDemo ? (
          <div className="stack">
            <div className="alert info">
              Demo mode: no database is connected yet, so data stays in this browser.
            </div>
            <button className="btn primary" disabled={busy} onClick={() => startDemo(true)}>
              Try it with sample data
            </button>
            <button className="btn" disabled={busy} onClick={() => startDemo(false)}>
              Start with an empty account
            </button>
          </div>
        ) : (
          <form className="stack" onSubmit={submit} noValidate>
            <div className="tabs" role="tablist">
              <button type="button" role="tab" aria-selected={mode === 'signin'} className={mode === 'signin' ? 'active' : ''} onClick={() => setMode('signin')}>
                Sign in
              </button>
              <button type="button" role="tab" aria-selected={mode === 'signup'} className={mode === 'signup' ? 'active' : ''} onClick={() => setMode('signup')}>
                Create account
              </button>
            </div>
            <label className="field">
              <span>Email</span>
              <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </label>
            <label className="field">
              <span>Password</span>
              <input
                type="password"
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
              />
            </label>
            {error && <div className="alert error" role="alert">{error}</div>}
            {message && <div className="alert success">{message}</div>}
            <button className="btn primary" type="submit" disabled={busy}>
              {busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : 'Sign in'}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}

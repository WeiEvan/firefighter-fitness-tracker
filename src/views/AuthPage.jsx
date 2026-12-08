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
    if (mode !== 'forgot' && password.length < 6) return setError('Password must be at least 6 characters.')
    setBusy(true)
    try {
      if (mode === 'forgot') {
        await api.requestPasswordReset(email.trim())
        // Same message whether or not the email has an account, so accounts can't be guessed.
        setMessage('If an account uses that email, a reset link is on its way. Check your inbox (and spam folder).')
      } else if (mode === 'signup') {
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

  function switchMode(next) {
    setMode(next)
    setError('')
    setMessage('')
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
            {mode === 'forgot' ? (
              <div>
                <h2 className="h3">Reset your password</h2>
                <p className="muted small">Enter your account email and we’ll send you a link to choose a new password.</p>
              </div>
            ) : (
              <div className="tabs" role="tablist">
                <button type="button" role="tab" aria-selected={mode === 'signin'} className={mode === 'signin' ? 'active' : ''} onClick={() => switchMode('signin')}>
                  Sign in
                </button>
                <button type="button" role="tab" aria-selected={mode === 'signup'} className={mode === 'signup' ? 'active' : ''} onClick={() => switchMode('signup')}>
                  Create account
                </button>
              </div>
            )}
            <label className="field">
              <span>Email</span>
              <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </label>
            {mode !== 'forgot' && (
              <label className="field">
                <span className="label-row">
                  Password
                  {mode === 'signin' && (
                    <button type="button" className="link-btn" onClick={() => switchMode('forgot')}>
                      Forgot password?
                    </button>
                  )}
                </span>
                <input
                  type="password"
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                />
              </label>
            )}
            {error && <div className="alert error" role="alert">{error}</div>}
            {message && <div className="alert success">{message}</div>}
            <button className="btn primary" type="submit" disabled={busy}>
              {busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : mode === 'forgot' ? 'Send reset link' : 'Sign in'}
            </button>
            {mode === 'forgot' && (
              <button type="button" className="btn ghost" onClick={() => switchMode('signin')}>
                ← Back to sign in
              </button>
            )}
          </form>
        )}
      </div>
    </div>
  )
}

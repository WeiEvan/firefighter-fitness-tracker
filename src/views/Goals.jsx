'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useData } from '../components/AppShell.jsx'
import { api, isDemo } from '../lib/api.js'
import { EXERCISES, formatValue, parseValue, unitLabel } from '../lib/exercises.js'

export default function Goals() {
  const { user, profile, goals, refresh } = useData()
  const router = useRouter()
  const isSetup = !profile || goals.length === 0

  const [name, setName] = useState(profile?.display_name ?? '')
  const [targets, setTargets] = useState(() =>
    Object.fromEntries(
      EXERCISES.map((ex) => {
        const g = goals.find((x) => x.exercise === ex.id)
        return [ex.id, g ? formatValue(Number(g.target_value), ex.unit) : '']
      }),
    ),
  )
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(false)
  const [saveError, setSaveError] = useState('')

  async function submit(e) {
    e.preventDefault()
    setSaved(false)
    setSaveError('')
    const nextErrors = {}
    const trimmed = name.trim()
    if (!trimmed) nextErrors.name = 'Enter a display name.'
    else if (trimmed.length > 60) nextErrors.name = 'Keep it under 60 characters.'

    const parsed = []
    for (const ex of EXERCISES) {
      const r = parseValue(targets[ex.id], ex.unit)
      if (r.error) nextErrors[ex.id] = r.error
      else parsed.push({ exercise: ex.id, target_value: r.value })
    }
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return

    setBusy(true)
    try {
      await api.saveProfile(user.id, trimmed)
      await api.saveGoals(user.id, parsed)
      await refresh()
      if (isSetup) router.push('/')
      else setSaved(true)
    } catch (err) {
      setSaveError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section>
      <h1 className="page-title">{isSetup ? 'Set up your profile' : 'Profile & goals'}</h1>
      <p className="muted lead">
        Choose your own targets. Departments and academies use different tests, so these are
        personal goals, not an official standard.
      </p>

      <form className="card stack" onSubmit={submit} noValidate>
        <label className="field">
          <span>Display name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} autoComplete="nickname" />
          {errors.name && <small className="field-error">{errors.name}</small>}
        </label>

        <div className="goal-grid">
          {EXERCISES.map((ex) => (
            <label className="field" key={ex.id}>
              <span>
                {ex.name} target <em className="muted">({unitLabel(ex.unit)}, {ex.better} is better)</em>
              </span>
              <input
                inputMode={ex.unit === 'reps' ? 'numeric' : 'text'}
                placeholder={`e.g. ${ex.exampleTarget}`}
                value={targets[ex.id]}
                onChange={(e) => setTargets({ ...targets, [ex.id]: e.target.value })}
              />
              {errors[ex.id] ? <small className="field-error">{errors[ex.id]}</small> : <small className="muted">{ex.inputHint}</small>}
            </label>
          ))}
        </div>

        {saveError && <div className="alert error" role="alert">{saveError}</div>}
        {saved && <div className="alert success">Goals saved.</div>}
        <div className="row">
          <button className="btn primary" type="submit" disabled={busy}>
            {busy ? 'Saving…' : isSetup ? 'Save and go to dashboard' : 'Save goals'}
          </button>
        </div>
      </form>

      {!isDemo && !isSetup && (
        <div className="card stack muted-card">
          <h2 className="h3">Account</h2>
          <p className="muted">Signed in as {user.email}</p>
          <div className="row">
            <Link className="btn" href="/reset-password">Change password</Link>
          </div>
        </div>
      )}

      {isDemo && !isSetup && (
        <div className="card stack muted-card">
          <h2 className="h3">Demo data</h2>
          <p className="muted">Clear everything saved in this browser and start over.</p>
          <div className="row">
            <button
              className="btn danger"
              type="button"
              onClick={() => {
                if (confirm('Delete all demo data in this browser? This cannot be undone.')) api.resetDemo()
              }}
            >
              Reset demo
            </button>
          </div>
        </div>
      )}
    </section>
  )
}

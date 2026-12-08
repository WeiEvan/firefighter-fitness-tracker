'use client'

import { useState } from 'react'
import { EXERCISES, EXERCISE_BY_ID, formatValue, parseValue, todayISO, unitLabel } from '../lib/exercises.js'

/** Form for adding or editing one result. Calls onSubmit({exercise, result_date, value, notes}). */
export default function ResultForm({ initial, defaultExercise, submitLabel, onSubmit, onCancel }) {
  const [exercise, setExercise] = useState(initial?.exercise ?? defaultExercise ?? EXERCISES[0].id)
  const [date, setDate] = useState(initial?.result_date ?? todayISO())
  const [raw, setRaw] = useState(initial ? formatValue(Number(initial.value), initial.unit) : '')
  const [notes, setNotes] = useState(initial?.notes ?? '')
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const [submitError, setSubmitError] = useState('')

  const ex = EXERCISE_BY_ID[exercise]

  async function submit(e) {
    e.preventDefault()
    setSubmitError('')
    const next = {}
    const parsed = parseValue(raw, ex.unit)
    if (parsed.error) next.value = parsed.error
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) next.date = 'Pick a date.'
    else if (date > todayISO()) next.date = 'The date can’t be in the future.'
    if (notes.length > 200) next.notes = 'Keep notes under 200 characters.'
    setErrors(next)
    if (Object.keys(next).length) return

    setBusy(true)
    try {
      await onSubmit({ exercise, result_date: date, value: parsed.value, notes: notes.trim() })
    } catch (err) {
      setSubmitError(err.message)
      setBusy(false)
    }
  }

  return (
    <form className="stack" onSubmit={submit} noValidate>
      <fieldset className="field">
        <legend>Exercise</legend>
        <div className="chip-group">
          {EXERCISES.map((x) => (
            <button
              type="button"
              key={x.id}
              className={`chip ${x.id === exercise ? 'active' : ''}`}
              aria-pressed={x.id === exercise}
              onClick={() => {
                if (x.unit !== ex.unit) setRaw('')
                setExercise(x.id)
              }}
            >
              {x.name}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="two-col">
        <label className="field">
          <span>Date</span>
          <input type="date" value={date} max={todayISO()} onChange={(e) => setDate(e.target.value)} />
          {errors.date && <small className="field-error">{errors.date}</small>}
        </label>
        <label className="field">
          <span>Result <em className="muted">({unitLabel(ex.unit)})</em></span>
          <input
            inputMode={ex.unit === 'reps' ? 'numeric' : 'text'}
            placeholder={ex.unit === 'reps' ? 'e.g. 35' : 'e.g. 15:42'}
            value={raw}
            onChange={(e) => setRaw(e.target.value)}
            autoFocus={!initial}
          />
          {errors.value ? <small className="field-error">{errors.value}</small> : <small className="muted">{ex.inputHint}</small>}
        </label>
      </div>

      <label className="field">
        <span>Notes <em className="muted">(optional)</em></span>
        <input value={notes} maxLength={200} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. windy, track, felt strong" />
        {errors.notes && <small className="field-error">{errors.notes}</small>}
      </label>

      {submitError && <div className="alert error" role="alert">{submitError}</div>}
      <div className="row">
        <button className="btn primary" type="submit" disabled={busy}>
          {busy ? 'Saving…' : submitLabel}
        </button>
        {onCancel && (
          <button className="btn ghost" type="button" onClick={onCancel} disabled={busy}>
            Cancel
          </button>
        )}
      </div>
    </form>
  )
}

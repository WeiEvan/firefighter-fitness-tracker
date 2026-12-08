'use client'

import { useState } from 'react'
import {
  ALL_TYPES,
  EXERCISES,
  EXERCISE_BY_ID,
  OTHER_UNITS,
  formatValue,
  parseValue,
  todayISO,
  unitLabel,
} from '../lib/exercises.js'

const PLACEHOLDER = { seconds: 'e.g. 15:42', reps: 'e.g. 35', miles: 'e.g. 3.1' }
const HINT = { seconds: 'Time as mm:ss', reps: 'Number of repetitions', miles: 'Distance in miles' }

/**
 * Form for adding or editing one result.
 * Calls onSubmit({ exercise, custom_name, result_date, value, unit, notes }).
 */
export default function ResultForm({ initial, defaultExercise, submitLabel, onSubmit, onCancel }) {
  const [exercise, setExercise] = useState(initial?.exercise ?? defaultExercise ?? EXERCISES[0].id)
  const [customName, setCustomName] = useState(initial?.custom_name ?? '')
  const [otherUnit, setOtherUnit] = useState(initial?.exercise === 'other' ? initial.unit ?? 'none' : 'none')
  const [date, setDate] = useState(initial?.result_date ?? todayISO())
  const [raw, setRaw] = useState(
    initial && initial.value != null ? formatValue(Number(initial.value), initial.unit) : '',
  )
  const [notes, setNotes] = useState(initial?.notes ?? '')
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const [submitError, setSubmitError] = useState('')

  const isOther = exercise === 'other'
  const unit = isOther ? otherUnit : EXERCISE_BY_ID[exercise].unit
  const hasAmount = unit !== 'none'

  function pickExercise(id) {
    const nextUnit = id === 'other' ? otherUnit : EXERCISE_BY_ID[id].unit
    if (nextUnit !== unit) setRaw('')
    setExercise(id)
  }

  async function submit(e) {
    e.preventDefault()
    setSubmitError('')
    const next = {}
    const name = customName.trim()
    if (isOther) {
      if (!name) next.name = 'Type what workout you did.'
      else if (name.length > 60) next.name = 'Keep the name under 60 characters.'
    }
    let value = null
    if (hasAmount) {
      const parsed = parseValue(raw, unit)
      if (parsed.error) next.value = parsed.error
      else value = parsed.value
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) next.date = 'Pick a date.'
    else if (date > todayISO()) next.date = 'The date can’t be in the future.'
    if (notes.length > 200) next.notes = 'Keep notes under 200 characters.'
    setErrors(next)
    if (Object.keys(next).length) return

    setBusy(true)
    try {
      await onSubmit({
        exercise,
        custom_name: isOther ? name : null,
        result_date: date,
        value,
        unit,
        notes: notes.trim(),
      })
    } catch (err) {
      setSubmitError(err.message)
      setBusy(false)
    }
  }

  return (
    <form className="stack" onSubmit={submit} noValidate>
      <fieldset className="field">
        <legend>Workout</legend>
        <div className="chip-group">
          {ALL_TYPES.map((x) => (
            <button
              type="button"
              key={x.id}
              className={`chip ${x.id === exercise ? 'active' : ''}`}
              aria-pressed={x.id === exercise}
              onClick={() => pickExercise(x.id)}
            >
              {x.id === 'other' ? 'Other…' : x.name}
            </button>
          ))}
        </div>
      </fieldset>

      {isOther && (
        <div className="other-box stack">
          <label className="field">
            <span>What did you do?</span>
            <input
              value={customName}
              maxLength={60}
              onChange={(e) => setCustomName(e.target.value)}
              placeholder="e.g. Stair climb, swim, hose drag practice"
              autoFocus={!initial}
            />
            {errors.name && <small className="field-error">{errors.name}</small>}
          </label>
          <fieldset className="field">
            <legend>Measure it by <em className="muted">(optional)</em></legend>
            <div className="chip-group">
              {OTHER_UNITS.map((u) => (
                <button
                  type="button"
                  key={u.id}
                  className={`chip small ${otherUnit === u.id ? 'active' : ''}`}
                  aria-pressed={otherUnit === u.id}
                  onClick={() => {
                    if (u.id !== otherUnit) setRaw('')
                    setOtherUnit(u.id)
                  }}
                >
                  {u.label}
                </button>
              ))}
            </div>
          </fieldset>
        </div>
      )}

      <div className="two-col">
        <label className="field">
          <span>Date</span>
          <input type="date" value={date} max={todayISO()} onChange={(e) => setDate(e.target.value)} />
          {errors.date && <small className="field-error">{errors.date}</small>}
        </label>
        {hasAmount && (
          <label className="field">
            <span>{isOther ? 'Amount' : 'Result'} <em className="muted">({unitLabel(unit)})</em></span>
            <input
              inputMode={unit === 'reps' ? 'numeric' : unit === 'miles' ? 'decimal' : 'text'}
              placeholder={PLACEHOLDER[unit]}
              value={raw}
              onChange={(e) => setRaw(e.target.value)}
              autoFocus={!initial && !isOther}
            />
            {errors.value ? (
              <small className="field-error">{errors.value}</small>
            ) : (
              <small className="muted">{isOther ? HINT[unit] : EXERCISE_BY_ID[exercise].inputHint}</small>
            )}
          </label>
        )}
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

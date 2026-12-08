'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useData } from '../components/AppShell.jsx'
import { api } from '../lib/api.js'
import { ALL_TYPES, EXERCISES, EXERCISE_BY_ID, exerciseStats, formatDate, resultAmount, resultName } from '../lib/exercises.js'
import ResultForm from '../components/ResultForm.jsx'

export default function History() {
  const { results, goals, refresh } = useData()
  const [filter, setFilter] = useState('all')
  const [editingId, setEditingId] = useState(null)
  const [error, setError] = useState('')

  const bestIds = useMemo(() => {
    const ids = new Set()
    for (const ex of EXERCISES) {
      const s = exerciseStats(ex, results, goals.find((g) => g.exercise === ex.id))
      if (s.best) ids.add(s.best.id)
    }
    return ids
  }, [results, goals])

  const rows = useMemo(
    () =>
      results
        .filter((r) => filter === 'all' || r.exercise === filter)
        .sort((a, b) =>
          b.result_date === a.result_date
            ? String(b.created_at).localeCompare(String(a.created_at))
            : b.result_date.localeCompare(a.result_date),
        ),
    [results, filter],
  )

  async function remove(r) {
    const amount = resultAmount(r)
    if (!confirm(`Delete ${resultName(r)}${amount ? ` ${amount}` : ''} on ${formatDate(r.result_date)}?`)) return
    setError('')
    try {
      await api.deleteResult(r.id)
      await refresh()
    } catch (e) {
      setError(e.message)
    }
  }

  async function update(id, r) {
    await api.updateResult(id, r)
    await refresh()
    setEditingId(null)
  }

  return (
    <section>
      <h1 className="page-title">History</h1>
      <p className="muted lead">Every result you’ve logged. Edit a typo or delete a duplicate.</p>

      <div className="chip-group filter-bar" role="group" aria-label="Filter by exercise">
        <button className={`chip ${filter === 'all' ? 'active' : ''}`} aria-pressed={filter === 'all'} onClick={() => setFilter('all')}>
          All
        </button>
        {ALL_TYPES.map((ex) => (
          <button key={ex.id} className={`chip ${filter === ex.id ? 'active' : ''}`} aria-pressed={filter === ex.id} onClick={() => setFilter(ex.id)}>
            {ex.short}
          </button>
        ))}
      </div>

      {error && <div className="alert error" role="alert">{error}</div>}

      {rows.length === 0 ? (
        <div className="card empty">
          <p>No results yet{filter === 'other' ? ' for other workouts' : filter !== 'all' ? ` for ${EXERCISE_BY_ID[filter].name}` : ''}.</p>
          <Link className="btn primary" href="/log">Log a result</Link>
        </div>
      ) : (
        <ul className="history-list">
          {rows.map((r) => {
            if (editingId === r.id) {
              return (
                <li key={r.id} className="card">
                  <h2 className="h3">Edit result</h2>
                  <ResultForm initial={r} submitLabel="Save changes" onSubmit={(v) => update(r.id, v)} onCancel={() => setEditingId(null)} />
                </li>
              )
            }
            return (
              <li key={r.id} className="card history-row">
                <div className="history-main">
                  <span className={`ex-dot ex-${r.exercise}`} aria-hidden="true" />
                  <div>
                    <div className="history-title">
                      {resultName(r)}
                      {r.exercise === 'other' && <span className="badge other">Other</span>}
                      {bestIds.has(r.id) && <span className="badge pb">Personal best</span>}
                    </div>
                    <div className="muted small">
                      {formatDate(r.result_date)}
                      {r.notes ? ` · ${r.notes}` : ''}
                    </div>
                  </div>
                </div>
                <div className="history-value">
                  {resultAmount(r) || <span className="muted small">Done ✓</span>}
                </div>
                <div className="history-actions">
                  <button className="btn ghost small" onClick={() => setEditingId(r.id)}>Edit</button>
                  <button className="btn ghost small danger-text" onClick={() => remove(r)}>Delete</button>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

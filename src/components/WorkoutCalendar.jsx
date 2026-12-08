'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { ALL_TYPES, formatDate, resultAmount, resultName, todayISO } from '../lib/exercises.js'

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const ORDER = ALL_TYPES.map((t) => t.id)
const pad = (n) => String(n).padStart(2, '0')

/** Background for a day: one solid color, or equal stripes when several workout types were done. */
function dayFill(types) {
  if (types.length === 0) return undefined
  if (types.length === 1) return `var(--c-${types[0]})`
  const step = 100 / types.length
  const stops = types.map((t, i) => `var(--c-${t}) ${i * step}% ${(i + 1) * step}%`)
  return `linear-gradient(135deg, ${stops.join(', ')})`
}

/** Month calendar where each day is filled with the colors of the workouts done that day. */
export default function WorkoutCalendar({ results }) {
  const today = todayISO()
  const [ty, tm] = today.split('-').map(Number)
  const [view, setView] = useState({ year: ty, month: tm }) // month is 1–12
  const [selected, setSelected] = useState(today)

  // Group results by date once.
  const byDate = useMemo(() => {
    const map = new Map()
    for (const r of results) {
      if (!map.has(r.result_date)) map.set(r.result_date, [])
      map.get(r.result_date).push(r)
    }
    return map
  }, [results])

  const { year, month } = view
  const prefix = `${year}-${pad(month)}-`
  const daysInMonth = new Date(year, month, 0).getDate()
  const firstWeekday = new Date(year, month - 1, 1).getDay()
  const isCurrentMonth = year === ty && month === tm

  const cells = []
  for (let i = 0; i < firstWeekday; i++) cells.push(null)
  for (let d = 1; d <= daysInMonth; d++) cells.push(d)

  const monthResults = results.filter((r) => r.result_date.startsWith(prefix))
  const activeDays = new Set(monthResults.map((r) => r.result_date)).size
  const typesThisMonth = ORDER.filter((id) => monthResults.some((r) => r.exercise === id))

  function shift(delta) {
    let m = month + delta
    let y = year
    if (m < 1) { m = 12; y -= 1 }
    if (m > 12) { m = 1; y += 1 }
    setView({ year: y, month: m })
    setSelected(null)
  }

  const selectedResults = selected ? byDate.get(selected) ?? [] : []
  const monthLabel = new Date(year, month - 1, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })

  return (
    <div className="card calendar-card">
      <div className="cal-head">
        <div>
          <div className="eyebrow">Workout calendar</div>
          <h2 className="h3 cal-title">{monthLabel}</h2>
          <p className="muted small">
            {activeDays === 0 ? 'No workouts logged this month yet.' : `${activeDays} workout day${activeDays === 1 ? '' : 's'} this month`}
          </p>
        </div>
        <div className="cal-nav">
          <button className="btn ghost small" onClick={() => shift(-1)} aria-label="Previous month">‹</button>
          {!isCurrentMonth && (
            <button className="btn ghost small" onClick={() => { setView({ year: ty, month: tm }); setSelected(today) }}>
              Today
            </button>
          )}
          <button className="btn ghost small" onClick={() => shift(1)} aria-label="Next month" disabled={isCurrentMonth}>›</button>
        </div>
      </div>

      <div className="cal-grid" role="grid" aria-label={`Workouts in ${monthLabel}`}>
        {WEEKDAYS.map((w) => (
          <div key={w} className="cal-weekday" role="columnheader">{w}</div>
        ))}
        {cells.map((d, i) => {
          if (d === null) return <div key={`blank-${i}`} className="cal-cell blank" aria-hidden="true" />
          const iso = prefix + pad(d)
          const dayResults = byDate.get(iso) ?? []
          const types = ORDER.filter((id) => dayResults.some((r) => r.exercise === id))
          const label = types.length
            ? `${formatDate(iso)}: ${dayResults.map(resultName).join(', ')}`
            : `${formatDate(iso)}: no workouts`
          return (
            <button
              key={iso}
              type="button"
              role="gridcell"
              className={`cal-cell ${types.length ? 'has' : ''} ${iso === today ? 'today' : ''} ${iso === selected ? 'selected' : ''} ${iso > today ? 'future' : ''}`}
              style={{ background: dayFill(types) }}
              onClick={() => setSelected(iso === selected ? null : iso)}
              aria-label={label}
              aria-pressed={iso === selected}
              title={label}
            >
              <span className="cal-num">{d}</span>
              {dayResults.length > 1 && <span className="cal-count">{dayResults.length}</span>}
            </button>
          )
        })}
      </div>

      <div className="cal-legend" aria-label="Color key">
        {ALL_TYPES.map((t) => (
          <span key={t.id} className={`legend-item ${typesThisMonth.includes(t.id) ? '' : 'dim'}`}>
            <span className={`ex-dot ex-${t.id}`} aria-hidden="true" />
            {t.id === 'other' ? 'Other' : t.short}
          </span>
        ))}
      </div>

      {selected && (
        <div className="cal-day">
          <div className="cal-day-head">
            <strong>{formatDate(selected)}</strong>
            {selected <= today && (
              <Link className="btn small" href="/log">+ Log</Link>
            )}
          </div>
          {selectedResults.length === 0 ? (
            <p className="muted small">No workouts logged this day.</p>
          ) : (
            <ul className="cal-day-list">
              {selectedResults.map((r) => (
                <li key={r.id}>
                  <span className={`ex-dot ex-${r.exercise}`} aria-hidden="true" />
                  <span className="cal-day-name">{resultName(r)}</span>
                  <span className="muted">{resultAmount(r) || 'Done'}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}


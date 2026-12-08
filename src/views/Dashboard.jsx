'use client'

import Link from 'next/link'
import { useData } from '../components/AppShell.jsx'
import { EXERCISES, activityStats, exerciseStats, formatDate, formatValue, trainingFocus } from '../lib/exercises.js'
import ExerciseChart from '../components/ExerciseChart.jsx'
import WorkoutCalendar from '../components/WorkoutCalendar.jsx'
import InstallPrompt from '../components/InstallPrompt.jsx'

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`

/** Three tiles: weekly streak, this week's workouts, best streak. */
function ConsistencyStrip({ activity: a }) {
  let streakNote
  if (a.streak === 0) streakNote = 'Log a workout to start one'
  else if (!a.activeThisWeek) streakNote = 'Log one this week to keep it going'
  else streakNote = 'Weeks in a row with a workout'

  return (
    <div className="stat-strip" aria-label="Consistency">
      <div className={`card stat-tile ${a.streak > 0 ? 'hot' : ''}`}>
        <div className="stat-label">Streak</div>
        <div className="stat-big">
          <span aria-hidden="true">{a.streak > 0 ? '🔥 ' : ''}</span>
          {plural(a.streak, 'week')}
        </div>
        <div className="muted small">{streakNote}</div>
      </div>
      <div className="card stat-tile">
        <div className="stat-label">This week</div>
        <div className="stat-big">{plural(a.thisWeekWorkouts, 'workout')}</div>
        <div className="muted small">
          {a.thisWeekDays === 0 ? 'Nothing logged since Sunday' : `on ${plural(a.thisWeekDays, 'day')} since Sunday`}
        </div>
      </div>
      <div className="card stat-tile">
        <div className="stat-label">Best streak</div>
        <div className="stat-big">{plural(a.bestStreak, 'week')}</div>
        <div className="muted small">{a.bestStreak > 0 && a.streak === a.bestStreak ? 'You’re at your best!' : 'Your longest run'}</div>
      </div>
    </div>
  )
}

function describeGap(s) {
  if (!s.target) return 'No target set'
  if (s.count === 0) return 'No results yet'
  if (s.metTarget) return 'Target met'
  const amount = formatValue(s.gap, s.ex.unit)
  if (s.ex.unit === 'reps') return `${amount} more reps to target`
  return s.ex.better === 'lower' ? `${amount} faster to target` : `${amount} longer to target`
}

function describeImprovement(s) {
  if (s.count < 2) return null
  if (s.improvement === 0) return 'No change since first entry'
  const amount = formatValue(Math.abs(s.improvement), s.ex.unit)
  const unit = s.ex.unit === 'reps' ? ' reps' : ''
  if (s.improvement > 0) {
    return s.ex.better === 'lower' ? `${amount} faster than first entry` : `+${amount}${unit} since first entry`
  }
  return s.ex.better === 'lower' ? `${amount} slower than first entry` : `−${amount}${unit} since first entry`
}

function FocusCard({ focus }) {
  if (focus.kind === 'missing') {
    return (
      <div className="card focus-card">
        <div className="eyebrow">Training focus</div>
        <h2>Log a result to get a suggestion</h2>
        <p className="muted">
          No results yet for {focus.stats.map((s) => s.ex.name).join(', ')}. Log one so the app can compare
          it with your target.
        </p>
        <Link className="btn primary" href={`/log?exercise=${focus.stats[0].ex.id}`}>Log {focus.stats[0].ex.name.toLowerCase()}</Link>
      </div>
    )
  }
  if (focus.kind === 'all-met') {
    return (
      <div className="card focus-card met">
        <div className="eyebrow">Training focus</div>
        <h2>Every target met 🎉</h2>
        <p className="muted">Your latest results meet all four targets. Consider raising a goal to keep progressing.</p>
        <Link className="btn" href="/goals">Adjust goals</Link>
      </div>
    )
  }
  if (focus.kind !== 'focus') return null
  const s = focus.stats
  return (
    <div className="card focus-card">
      <div className="eyebrow">Training focus</div>
      <h2>{s.ex.name}</h2>
      <p className="muted">
        Furthest from target: latest {formatValue(Number(s.latest.value), s.ex.unit)} vs. target{' '}
        {formatValue(s.target, s.ex.unit)} ({Math.round(s.gapPct * 100)}% to go).
      </p>
      <div className="suggestion">
        <strong>Try this week:</strong> {focus.suggestion}
      </div>
      <details>
        <summary>More ideas</summary>
        <ul>
          {focus.others.map((o) => <li key={o}>{o}</li>)}
        </ul>
      </details>
      <p className="muted small">General training ideas only — not an official readiness rating.</p>
    </div>
  )
}

export default function Dashboard() {
  const { profile, goals, results } = useData()
  const stats = EXERCISES.map((ex) => exerciseStats(ex, results, goals.find((g) => g.exercise === ex.id)))
  const focus = trainingFocus(stats)
  const met = stats.filter((s) => s.metTarget).length
  const activity = activityStats(results)

  return (
    <section>
      <div className="page-head">
        <div>
          <h1 className="page-title">Hi, {profile?.display_name}</h1>
          <p className="muted lead">
            {results.length === 0
              ? 'Log your first result to start tracking progress.'
              : `${results.length} results logged · ${met} of ${stats.length} targets met`}
          </p>
        </div>
        <Link className="btn primary hide-sm" href="/log">+ Log result</Link>
      </div>

      <InstallPrompt />

      <ConsistencyStrip activity={activity} />

      <FocusCard focus={focus} />

      <WorkoutCalendar results={results} />

      <div className="ex-grid">
        {stats.map((s) => {
          const isFocus = focus.kind === 'focus' && focus.stats.ex.id === s.ex.id
          return (
            <article key={s.ex.id} className={`card ex-card ${isFocus ? 'is-focus' : ''}`}>
              <header className="ex-head">
                <h2 className="h3">
                  <span className={`ex-dot ex-${s.ex.id}`} aria-hidden="true" />
                  {s.ex.name}
                </h2>
                {isFocus && <span className="badge focus">Focus</span>}
                {s.metTarget && <span className="badge met">Target met</span>}
              </header>

              {s.count === 0 ? (
                <div className="ex-empty">
                  <p className="muted">No results yet. Target: {s.target ? formatValue(s.target, s.ex.unit) : '—'}</p>
                  <Link className="btn small" href={`/log?exercise=${s.ex.id}`}>Log first result</Link>
                </div>
              ) : (
                <>
                  <div className="ex-stats">
                    <div>
                      <div className="stat-label">Latest</div>
                      <div className="stat-value">{formatValue(Number(s.latest.value), s.ex.unit)}</div>
                      <div className="muted small">{formatDate(s.latest.result_date)}</div>
                    </div>
                    <div>
                      <div className="stat-label">Personal best</div>
                      <div className="stat-value">
                        {formatValue(Number(s.best.value), s.ex.unit)}
                        {s.latestIsBest && <span className="badge pb inline">New</span>}
                      </div>
                      <div className="muted small">{formatDate(s.best.result_date)}</div>
                    </div>
                    <div>
                      <div className="stat-label">Target</div>
                      <div className="stat-value">{s.target ? formatValue(s.target, s.ex.unit) : '—'}</div>
                      <div className="muted small">{s.ex.better} is better</div>
                    </div>
                  </div>

                  {s.target && (
                    <div className="progress-wrap">
                      <div
                        className="progress"
                        role="progressbar"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={Math.round(s.progressPct)}
                        aria-label={`${s.ex.name} progress to target`}
                      >
                        <div className={`progress-bar ${s.metTarget ? 'met' : ''}`} style={{ width: `${s.progressPct}%` }} />
                      </div>
                      <div className="progress-meta small">
                        <span>{describeGap(s)}</span>
                        <span className="muted">{describeImprovement(s)}</span>
                      </div>
                    </div>
                  )}

                  <ExerciseChart stats={s} />
                </>
              )}
            </article>
          )
        })}
      </div>
    </section>
  )
}

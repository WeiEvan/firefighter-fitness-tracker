// Exercise definitions, formatting and the progress / training-focus calculations.

export const EXERCISES = [
  {
    id: 'run_2mi',
    name: 'Two-mile run',
    short: 'Run',
    unit: 'seconds',
    better: 'lower',
    inputHint: 'Time as mm:ss (e.g. 15:42)',
    exampleTarget: '14:00',
  },
  {
    id: 'pushups_2min',
    name: 'Push-ups (2 min)',
    short: 'Push-ups',
    unit: 'reps',
    better: 'higher',
    inputHint: 'Repetitions in two minutes',
    exampleTarget: '50',
  },
  {
    id: 'pullups',
    name: 'Pull-ups',
    short: 'Pull-ups',
    unit: 'reps',
    better: 'higher',
    inputHint: 'Repetitions in one set',
    exampleTarget: '12',
  },
  {
    id: 'plank',
    name: 'Plank hold',
    short: 'Plank',
    unit: 'seconds',
    better: 'higher',
    inputHint: 'Hold time as mm:ss (e.g. 2:30)',
    exampleTarget: '3:00',
  },
]

// "Other" is any workout the user names themselves (swim, stair climb, hike…).
// It has no target and isn't part of the dashboard stats, but shows in History and the calendar.
export const OTHER = {
  id: 'other',
  name: 'Other',
  short: 'Other',
  unit: null, // chosen per entry
  better: null,
}

// Amount types an "Other" workout can be measured in.
export const OTHER_UNITS = [
  { id: 'none', label: 'Just log it' },
  { id: 'seconds', label: 'Time (min:sec)' },
  { id: 'reps', label: 'Reps' },
  { id: 'miles', label: 'Miles' },
]

export const ALL_TYPES = [...EXERCISES, OTHER]
export const EXERCISE_BY_ID = Object.fromEntries(ALL_TYPES.map((e) => [e.id, e]))

/** The name to show for a result: the exercise name, or what the user typed for "Other". */
export function resultName(r) {
  return r.exercise === 'other' ? r.custom_name || 'Other workout' : EXERCISE_BY_ID[r.exercise]?.name ?? r.exercise
}

/** The amount to show for a result, with a unit word where it helps. Empty for "Just log it". */
export function resultAmount(r) {
  if (r.value == null || r.unit === 'none') return ''
  const v = formatValue(Number(r.value), r.unit)
  if (r.unit === 'reps') return `${v} reps`
  if (r.unit === 'miles') return `${v} mi`
  return v
}

// Prewritten, general training ideas used by the training-focus feature.
export const SUGGESTIONS = {
  run_2mi: [
    'Intervals: 6 × 400 m at goal pace with 90 s easy jog between.',
    'One steady easy run of 25–35 minutes at a pace you can talk at.',
    'Tempo run: 15 minutes at a "comfortably hard" effort after a warm-up.',
  ],
  pushups_2min: [
    'Grease the groove: 3–5 easy sets of push-ups spread through the day.',
    'Pyramid: 1-2-3-4-5-4-3-2-1 push-ups with short rests.',
    'Practice a timed 2-minute set once a week and note where you slow down.',
  ],
  pullups: [
    'Slow negatives: 3 sets of 3–5 pull-ups lowering for 3–5 seconds.',
    'Assisted pull-ups (band or partner) for 3 sets of 6–8.',
    'Inverted rows: 3 sets of 10 to build pulling strength.',
  ],
  plank: [
    'Plank ladder: 3 rounds of 30 s, 45 s, 60 s with 30 s rest.',
    'Side planks: 3 × 30 s per side to support a longer front plank.',
    'Dead bugs: 3 × 10 per side for core control.',
  ],
}

// ---------- formatting & parsing ----------

export function formatValue(value, unit) {
  if (value == null || Number.isNaN(value)) return '—'
  if (unit === 'miles') return `${Math.round(value * 100) / 100}`
  if (unit === 'seconds') {
    const total = Math.round(value)
    const m = Math.floor(total / 60)
    const s = total % 60
    return `${m}:${String(s).padStart(2, '0')}`
  }
  return `${Math.round(value)}`
}

export function unitLabel(unit) {
  if (unit === 'seconds') return 'min:sec'
  if (unit === 'miles') return 'miles'
  return 'reps'
}

/** Parses user input. Returns { value } or { error }. */
export function parseValue(raw, unit) {
  const text = String(raw ?? '').trim()
  if (!text) return { error: 'Enter a value.' }

  if (unit === 'seconds') {
    let seconds
    if (/^\d+$/.test(text)) {
      seconds = Number(text) // plain seconds
    } else {
      const match = text.match(/^(\d{1,3}):([0-5]?\d)$/)
      if (!match) return { error: 'Use mm:ss, for example 15:42.' }
      seconds = Number(match[1]) * 60 + Number(match[2])
    }
    if (seconds <= 0) return { error: 'Time must be greater than zero.' }
    if (seconds > 4 * 3600) return { error: 'That time looks too long.' }
    return { value: seconds }
  }

  if (unit === 'miles') {
    if (!/^\d*\.?\d+$/.test(text)) return { error: 'Enter miles as a number, e.g. 3 or 2.5.' }
    const miles = Number(text)
    if (miles <= 0) return { error: 'Distance must be greater than zero.' }
    if (miles > 200) return { error: 'That distance looks too long.' }
    return { value: miles }
  }

  if (!/^\d+$/.test(text)) return { error: 'Enter a whole number of repetitions.' }
  const reps = Number(text)
  if (reps <= 0) return { error: 'Repetitions must be greater than zero.' }
  if (reps > 1000) return { error: 'That number looks too high.' }
  return { value: reps }
}

export function todayISO() {
  const d = new Date()
  const off = d.getTimezoneOffset()
  return new Date(d.getTime() - off * 60000).toISOString().slice(0, 10)
}

export function formatDate(iso) {
  if (!iso) return ''
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

// ---------- calculations ----------

const isBetter = (ex, a, b) => (ex.better === 'lower' ? a < b : a > b)

/** Sorted (oldest first) results for one exercise. */
export function resultsFor(results, exerciseId) {
  return results
    .filter((r) => r.exercise === exerciseId)
    .sort((a, b) =>
      a.result_date === b.result_date
        ? String(a.created_at).localeCompare(String(b.created_at))
        : a.result_date.localeCompare(b.result_date),
    )
}

/**
 * Stats for one exercise: latest, best, first, improvement, gap to target.
 * gapPct is how far the latest result is from the target as a share of the target
 * (0 when the target is met). progressPct is 0–100 for the progress bar.
 */
export function exerciseStats(ex, results, goal) {
  const list = resultsFor(results, ex.id)
  const target = goal ? Number(goal.target_value) : null
  if (list.length === 0) {
    return { ex, count: 0, list, target, latest: null, best: null, first: null }
  }

  const first = list[0]
  const latest = list[list.length - 1]
  const best = list.reduce((b, r) => (isBetter(ex, Number(r.value), Number(b.value)) ? r : b))

  // Positive improvement always means "got better", whatever the direction.
  const improvement =
    ex.better === 'lower'
      ? Number(first.value) - Number(latest.value)
      : Number(latest.value) - Number(first.value)

  let gap = null
  let gapPct = null
  let progressPct = null
  let metTarget = null
  if (target) {
    const v = Number(latest.value)
    gap = ex.better === 'lower' ? v - target : target - v // > 0 means still short of target
    metTarget = gap <= 0
    gapPct = metTarget ? 0 : gap / target
    progressPct = metTarget
      ? 100
      : Math.max(0, Math.min(100, ex.better === 'lower' ? (target / v) * 100 : (v / target) * 100))
  }

  const latestIsBest = latest.id === best.id && list.length > 1

  return { ex, count: list.length, list, target, first, latest, best, improvement, gap, gapPct, progressPct, metTarget, latestIsBest }
}

/**
 * Picks the training focus: an exercise with no result yet (asks the user to log one),
 * otherwise the below-target exercise with the biggest percentage gap.
 */
export function trainingFocus(allStats) {
  const withGoal = allStats.filter((s) => s.target)
  if (withGoal.length === 0) return { kind: 'no-goals' }

  const missing = withGoal.filter((s) => s.count === 0)
  if (missing.length > 0) return { kind: 'missing', stats: missing }

  const below = withGoal.filter((s) => !s.metTarget).sort((a, b) => b.gapPct - a.gapPct)
  if (below.length === 0) return { kind: 'all-met' }

  const focus = below[0]
  // Rotate the suggestion weekly so it doesn't always show the same tip.
  const week = Math.floor(Date.now() / (7 * 24 * 3600 * 1000))
  const ideas = SUGGESTIONS[focus.ex.id]
  return { kind: 'focus', stats: focus, suggestion: ideas[week % ideas.length], others: ideas }
}

// ---------- consistency: streaks and weekly counts ----------

const toISO = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const fromISO = (iso) => {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

/** ISO date of the Sunday that starts the week containing `iso` (matches the calendar). */
export function weekStartISO(iso) {
  const d = fromISO(iso)
  d.setDate(d.getDate() - d.getDay())
  return toISO(d)
}

function addDaysISO(iso, days) {
  const d = fromISO(iso)
  d.setDate(d.getDate() + days)
  return toISO(d)
}

/**
 * Weekly consistency stats (weeks run Sunday–Saturday).
 * streak: consecutive weeks with at least one workout, counting back from this week —
 * or from last week if nothing is logged yet this week, so the streak isn't "lost" mid-week.
 */
export function activityStats(results, today = todayISO()) {
  const weeks = new Set(results.map((r) => weekStartISO(r.result_date)))
  const thisWeek = weekStartISO(today)
  const thisWeekResults = results.filter((r) => weekStartISO(r.result_date) === thisWeek && r.result_date <= today)
  const thisWeekDays = new Set(thisWeekResults.map((r) => r.result_date)).size

  let streak = 0
  let cursor = weeks.has(thisWeek) ? thisWeek : addDaysISO(thisWeek, -7)
  while (weeks.has(cursor)) {
    streak++
    cursor = addDaysISO(cursor, -7)
  }

  // Longest run of consecutive active weeks ever.
  let best = 0
  for (const w of weeks) {
    if (weeks.has(addDaysISO(w, -7))) continue // only count from the start of each run
    let len = 0
    let c = w
    while (weeks.has(c)) {
      len++
      c = addDaysISO(c, 7)
    }
    best = Math.max(best, len)
  }

  return {
    streak,
    bestStreak: best,
    activeThisWeek: weeks.has(thisWeek),
    thisWeekWorkouts: thisWeekResults.length,
    thisWeekDays,
  }
}

// Data layer. Uses Supabase when NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are set,
// otherwise a "demo mode" that keeps data in this browser's localStorage.
import { createClient } from '@supabase/supabase-js'
import { EXERCISE_BY_ID } from './exercises.js'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

export const isDemo = !(url && key)
const supabase = isDemo ? null : createClient(url, key)

function unwrap({ data, error }) {
  if (error) throw new Error(error.message)
  return data
}

// ---------------------------------------------------------------------------
// Supabase implementation
// ---------------------------------------------------------------------------
const remote = {
  async getUser() {
    const { data } = await supabase.auth.getSession()
    return data.session?.user ?? null
  },
  onAuthChange(callback) {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => callback(session?.user ?? null))
    return () => data.subscription.unsubscribe()
  },
  async signUp(email, password) {
    const data = unwrap(await supabase.auth.signUp({ email, password }))
    return { needsConfirmation: !data.session }
  },
  async signIn(email, password) {
    unwrap(await supabase.auth.signInWithPassword({ email, password }))
  },
  async signOut() {
    await supabase.auth.signOut()
  },
  /** Emails a reset link that opens /reset-password, signed in for that one purpose. */
  async requestPasswordReset(email) {
    unwrap(
      await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      }),
    )
  },
  async updatePassword(password) {
    unwrap(await supabase.auth.updateUser({ password }))
  },

  async getProfile(userId) {
    return unwrap(await supabase.from('profiles').select('*').eq('id', userId).maybeSingle())
  },
  async saveProfile(userId, displayName) {
    unwrap(
      await supabase
        .from('profiles')
        .upsert({ id: userId, display_name: displayName, updated_at: new Date().toISOString() }),
    )
  },

  async getGoals() {
    return unwrap(await supabase.from('goals').select('*'))
  },
  async saveGoals(userId, goals) {
    const rows = goals.map((g) => ({
      user_id: userId,
      exercise: g.exercise,
      target_value: g.target_value,
      unit: EXERCISE_BY_ID[g.exercise].unit,
      updated_at: new Date().toISOString(),
    }))
    unwrap(await supabase.from('goals').upsert(rows, { onConflict: 'user_id,exercise' }))
  },

  async listResults() {
    return unwrap(
      await supabase.from('results').select('*').order('result_date', { ascending: true }),
    )
  },
  async addResult(userId, r) {
    unwrap(
      await supabase.from('results').insert({
        user_id: userId,
        exercise: r.exercise,
        result_date: r.result_date,
        value: r.value,
        unit: r.unit,
        custom_name: r.exercise === 'other' ? r.custom_name : null,
        notes: r.notes || null,
      }),
    )
  },
  async updateResult(id, r) {
    unwrap(
      await supabase
        .from('results')
        .update({
          exercise: r.exercise,
          result_date: r.result_date,
          value: r.value,
          unit: r.unit,
          custom_name: r.exercise === 'other' ? r.custom_name : null,
          notes: r.notes || null,
        })
        .eq('id', id),
    )
  },
  async deleteResult(id) {
    unwrap(await supabase.from('results').delete().eq('id', id))
  },
}

// ---------------------------------------------------------------------------
// Demo (localStorage) implementation – one demo user, no passwords stored.
// ---------------------------------------------------------------------------
const STORE_KEY = 'fft-demo-v1'
const listeners = new Set()

function load() {
  try {
    return JSON.parse(localStorage.getItem(STORE_KEY)) ?? { user: null, profile: null, goals: [], results: [] }
  } catch {
    return { user: null, profile: null, goals: [], results: [] }
  }
}
function save(db) {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(db))
  } catch {
    /* storage unavailable – data lasts only for this page load */
  }
}
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()))
const notify = (user) => listeners.forEach((fn) => fn(user))

function sampleData() {
  // Twelve weeks of gradually improving results.
  const results = []
  const start = new Date()
  start.setDate(start.getDate() - 7 * 11 - 5)
  const base = { run_2mi: 16 * 60 + 30, pushups_2min: 28, pullups: 4, plank: 75 }
  const step = { run_2mi: -14, pushups_2min: 1.8, pullups: 0.5, plank: 7 }
  const dayOffset = { run_2mi: 0, pushups_2min: 1, pullups: 3, plank: 3 } // spread across the week
  const others = [
    { custom_name: 'Stair climb', value: 20 * 60, unit: 'seconds', day: 5 },
    { custom_name: 'Swim', value: 0.5, unit: 'miles', day: 5 },
    { custom_name: 'Weighted vest hike', value: 3, unit: 'miles', day: 5 },
    { custom_name: 'Yoga / mobility', value: null, unit: 'none', day: 2 },
  ]
  const at = (w, offset) => {
    const d = new Date(start)
    d.setDate(d.getDate() + w * 7 + offset)
    return d
  }
  const push = (d, row) =>
    results.push({
      id: uid(),
      result_date: d.toISOString().slice(0, 10),
      notes: null,
      custom_name: null,
      created_at: new Date(d.getTime() - 3600 * 1000 + 1000 * results.length).toISOString(),
      ...row,
    })

  for (let w = 0; w < 12; w++) {
    for (const ex of Object.keys(base)) {
      if (ex === 'pullups' && w % 2 === 1) continue
      const wobble = (Math.sin(w * 1.7 + ex.length) * Math.abs(step[ex])) / 1.5
      const value = Math.max(1, Math.round(base[ex] + step[ex] * w + wobble))
      push(at(w, dayOffset[ex]), { exercise: ex, value, unit: EXERCISE_BY_ID[ex].unit })
    }
    const o = others[w % others.length]
    push(at(w, o.day), { exercise: 'other', custom_name: o.custom_name, value: o.value, unit: o.unit })
  }
  return results
}

const demo = {
  async getUser() {
    return load().user
  },
  onAuthChange(callback) {
    listeners.add(callback)
    return () => listeners.delete(callback)
  },
  async startDemo({ withSampleData }) {
    const db = { user: { id: 'demo-user', email: 'demo@example.com' }, profile: null, goals: [], results: [] }
    if (withSampleData) {
      db.profile = { id: 'demo-user', display_name: 'Demo Candidate' }
      db.goals = [
        { id: uid(), exercise: 'run_2mi', target_value: 14 * 60, unit: 'seconds' },
        { id: uid(), exercise: 'pushups_2min', target_value: 50, unit: 'reps' },
        { id: uid(), exercise: 'pullups', target_value: 12, unit: 'reps' },
        { id: uid(), exercise: 'plank', target_value: 180, unit: 'seconds' },
      ]
      db.results = sampleData()
    }
    save(db)
    notify(db.user)
  },
  async signOut() {
    const db = load()
    db.user = null
    save(db)
    notify(null)
  },
  async resetDemo() {
    try {
      localStorage.removeItem(STORE_KEY)
    } catch {
      /* ignore */
    }
    notify(null)
  },

  async getProfile() {
    return load().profile
  },
  async saveProfile(userId, displayName) {
    const db = load()
    db.profile = { id: userId, display_name: displayName }
    save(db)
  },

  async getGoals() {
    return load().goals
  },
  async saveGoals(_userId, goals) {
    const db = load()
    for (const g of goals) {
      const existing = db.goals.find((x) => x.exercise === g.exercise)
      if (existing) existing.target_value = g.target_value
      else db.goals.push({ id: uid(), exercise: g.exercise, target_value: g.target_value, unit: EXERCISE_BY_ID[g.exercise].unit })
    }
    save(db)
  },

  async listResults() {
    return load().results
  },
  async addResult(_userId, r) {
    const db = load()
    db.results.push({ id: uid(), ...r, custom_name: r.exercise === 'other' ? r.custom_name : null, notes: r.notes || null, created_at: new Date().toISOString() })
    save(db)
  },
  async updateResult(id, r) {
    const db = load()
    const row = db.results.find((x) => x.id === id)
    if (!row) throw new Error('Result not found.')
    Object.assign(row, r, { custom_name: r.exercise === 'other' ? r.custom_name : null, notes: r.notes || null })
    save(db)
  },
  async deleteResult(id) {
    const db = load()
    db.results = db.results.filter((x) => x.id !== id)
    save(db)
  },
}

export const api = isDemo ? demo : remote

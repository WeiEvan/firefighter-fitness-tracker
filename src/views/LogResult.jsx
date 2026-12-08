'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useData } from '../components/AppShell.jsx'
import { api } from '../lib/api.js'
import { EXERCISE_BY_ID, formatValue } from '../lib/exercises.js'
import ResultForm from '../components/ResultForm.jsx'

export default function LogResult() {
  const { user, refresh } = useData()
  const params = useSearchParams()
  const [last, setLast] = useState(null)
  const [formKey, setFormKey] = useState(0)
  const preset = EXERCISE_BY_ID[params.get('exercise')] ? params.get('exercise') : undefined

  async function add(r) {
    await api.addResult(user.id, r)
    await refresh()
    setLast(r)
    setFormKey((k) => k + 1) // reset the form for the next entry
  }

  return (
    <section>
      <h1 className="page-title">Log a result</h1>
      <p className="muted lead">Record a workout result. You can fix or remove it later in History.</p>

      {last && (
        <div className="alert success">
          Saved {EXERCISE_BY_ID[last.exercise].name}: {formatValue(last.value, EXERCISE_BY_ID[last.exercise].unit)}.{' '}
          <Link href="/">See your dashboard →</Link>
        </div>
      )}

      <div className="card">
        <ResultForm
          key={formKey}
          defaultExercise={last?.exercise ?? preset}
          submitLabel="Save result"
          onSubmit={add}
        />
      </div>
    </section>
  )
}

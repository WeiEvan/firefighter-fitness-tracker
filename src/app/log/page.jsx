import { Suspense } from 'react'
import LogResult from '../../views/LogResult.jsx'

export const metadata = { title: 'Log a result · Firefighter Fitness Tracker' }

export default function Page() {
  return (
    <Suspense>
      <LogResult />
    </Suspense>
  )
}

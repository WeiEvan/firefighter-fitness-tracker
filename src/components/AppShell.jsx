'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { api, isDemo } from '../lib/api.js'
import AuthPage from '../views/AuthPage.jsx'

const DataContext = createContext(null)
export const useData = () => useContext(DataContext)

function DataProvider({ children }) {
  const [user, setUser] = useState(undefined) // undefined = still checking
  const [profile, setProfile] = useState(null)
  const [goals, setGoals] = useState([])
  const [results, setResults] = useState([])
  const [loadedFor, setLoadedFor] = useState(null) // id of the user whose data is loaded
  const [error, setError] = useState('')

  useEffect(() => {
    api.getUser().then(setUser)
    return api.onAuthChange(setUser)
  }, [])

  const refresh = useCallback(async () => {
    if (!user) return
    try {
      const [p, g, r] = await Promise.all([api.getProfile(user.id), api.getGoals(), api.listResults()])
      setProfile(p)
      setGoals(g)
      setResults(r)
      setError('')
    } catch (e) {
      setError(e.message)
    } finally {
      setLoadedFor(user.id)
    }
  }, [user])

  useEffect(() => {
    if (user) {
      refresh()
    } else {
      setProfile(null)
      setGoals([])
      setResults([])
      setLoadedFor(null)
    }
  }, [user, refresh])

  // Still loading whenever the loaded data doesn't belong to the current user.
  const loading = Boolean(user) && loadedFor !== user.id

  const value = useMemo(
    () => ({ user, profile, goals, results, loading, error, refresh }),
    [user, profile, goals, results, loading, error, refresh],
  )
  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}

const NAV = [
  { href: '/', label: 'Dashboard', icon: '▦' },
  { href: '/log', label: 'Log', icon: '+' },
  { href: '/history', label: 'History', icon: '☰' },
  { href: '/goals', label: 'Goals', icon: '◎' },
]

function NavLinks({ pathname, withIcons }) {
  return NAV.map((n) => (
    <Link key={n.href} href={n.href} className={pathname === n.href ? 'active' : ''} aria-current={pathname === n.href ? 'page' : undefined}>
      {withIcons && <span className="nav-icon" aria-hidden="true">{n.icon}</span>}
      {n.label}
    </Link>
  ))
}

function Shell({ children }) {
  const { user, profile, goals, loading, error } = useData()
  const pathname = usePathname()
  const router = useRouter()
  const isResetPage = pathname === '/reset-password'
  const needsSetup = Boolean(user) && !loading && (!profile || goals.length === 0)

  // New users set a name and targets first.
  useEffect(() => {
    if (needsSetup && pathname !== '/goals' && !isResetPage) router.replace('/goals')
  }, [needsSetup, pathname, router, isResetPage])

  // The password-reset page handles its own signed-in / signed-out states.
  if (isResetPage) return children

  if (user === undefined || loading || (needsSetup && pathname !== '/goals')) {
    return <div className="center-screen"><div className="spinner" aria-label="Loading" /></div>
  }
  if (!user) return <AuthPage />

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <img src="/favicon.svg" alt="" width="28" height="28" />
          <span>Firefighter Fitness Tracker</span>
        </div>
        <nav className="topnav" aria-label="Main">
          <NavLinks pathname={pathname} />
        </nav>
        <div className="account">
          {profile && <span className="muted hide-sm">{profile.display_name}</span>}
          <button className="btn ghost small" onClick={() => api.signOut()}>Sign out</button>
        </div>
      </header>

      {isDemo && (
        <div className="demo-banner">
          Demo mode — data is saved only in this browser. Connect Supabase to save it to an account.
        </div>
      )}
      {error && <div className="alert error" role="alert">Couldn’t load your data: {error}</div>}

      <main className="content">
        {children}
        <p className="disclaimer">
          This app is a personal training organizer. Targets are your own and are not an official
          firefighter hiring standard, and results here are not a CPAT score or certification.
        </p>
      </main>

      {!needsSetup && (
        <nav className="bottomnav" aria-label="Main">
          <NavLinks pathname={pathname} withIcons />
        </nav>
      )}
    </div>
  )
}

export default function AppShell({ children }) {
  return (
    <DataProvider>
      <Shell>{children}</Shell>
    </DataProvider>
  )
}

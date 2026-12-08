import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { HashRouter, Navigate, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { api, isDemo } from './lib/api.js'
import AuthPage from './pages/AuthPage.jsx'
import Dashboard from './pages/Dashboard.jsx'
import LogResult from './pages/LogResult.jsx'
import History from './pages/History.jsx'
import Goals from './pages/Goals.jsx'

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
  { to: '/', label: 'Dashboard', icon: '▦' },
  { to: '/log', label: 'Log', icon: '+' },
  { to: '/history', label: 'History', icon: '☰' },
  { to: '/goals', label: 'Goals', icon: '◎' },
]

function Shell() {
  const { user, profile, goals, loading, error } = useData()
  const location = useLocation()

  if (user === undefined || (user && loading)) {
    return <div className="center-screen"><div className="spinner" aria-label="Loading" /></div>
  }
  if (!user) return <AuthPage />

  // New users set a name and targets first.
  const needsSetup = !profile || goals.length === 0
  if (needsSetup && location.pathname !== '/goals') return <Navigate to="/goals" replace />

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <img src="favicon.svg" alt="" width="28" height="28" />
          <span>Firefighter Fitness Tracker</span>
        </div>
        <nav className="topnav" aria-label="Main">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end>{n.label}</NavLink>
          ))}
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
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/log" element={<LogResult />} />
          <Route path="/history" element={<History />} />
          <Route path="/goals" element={<Goals />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <p className="disclaimer">
          This app is a personal training organizer. Targets are your own and are not an official
          firefighter hiring standard, and results here are not a CPAT score or certification.
        </p>
      </main>

      {!needsSetup && (
        <nav className="bottomnav" aria-label="Main">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end>
              <span className="nav-icon" aria-hidden="true">{n.icon}</span>
              {n.label}
            </NavLink>
          ))}
        </nav>
      )}
    </div>
  )
}

export default function App() {
  return (
    <DataProvider>
      <HashRouter>
        <Shell />
      </HashRouter>
    </DataProvider>
  )
}

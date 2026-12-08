'use client'

import { useEffect, useState } from 'react'

const DISMISS_KEY = 'fft-install-dismissed'

function readDismissed() {
  try {
    return localStorage.getItem(DISMISS_KEY) === '1'
  } catch {
    return false
  }
}

/**
 * Suggests installing the app on phones:
 * - Android/Chrome/Edge: shows an "Install" button using the browser's install prompt.
 * - iPhone/iPad Safari: explains Share → Add to Home Screen (iOS has no install button).
 * Hidden when already installed or after the user dismisses it.
 */
export default function InstallPrompt() {
  const [mode, setMode] = useState(null) // 'prompt' | 'ios' | null
  const [deferred, setDeferred] = useState(null)

  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true
    if (standalone || readDismissed()) return

    const ua = window.navigator.userAgent
    const isIOS = /iPhone|iPad|iPod/.test(ua) || (ua.includes('Macintosh') && navigator.maxTouchPoints > 1)
    if (isIOS) setMode('ios')

    function onPrompt(e) {
      e.preventDefault()
      setDeferred(e)
      setMode('prompt')
    }
    function onInstalled() {
      setMode(null)
    }
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  function dismiss() {
    try {
      localStorage.setItem(DISMISS_KEY, '1')
    } catch {
      /* ignore */
    }
    setMode(null)
  }

  async function install() {
    if (!deferred) return
    deferred.prompt()
    await deferred.userChoice
    setDeferred(null)
    setMode(null)
  }

  if (!mode) return null

  return (
    <div className="card install-card" role="region" aria-label="Install the app">
      <img src="/icon-192.png" alt="" width="44" height="44" />
      <div className="install-text">
        <strong>Add it to your home screen</strong>
        {mode === 'prompt' ? (
          <span className="muted small">Open it like an app and log results right after a workout.</span>
        ) : (
          <span className="muted small">
            In Safari, tap <b>Share</b>, then <b>Add to Home Screen</b>.
          </span>
        )}
      </div>
      <div className="install-actions">
        {mode === 'prompt' && (
          <button className="btn primary small" onClick={install}>Install</button>
        )}
        <button className="btn ghost small" onClick={dismiss} aria-label="Dismiss">✕</button>
      </div>
    </div>
  )
}

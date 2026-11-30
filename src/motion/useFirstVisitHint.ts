import { useEffect, useState } from 'react'

const KEY = 'vault-cmdk-seen'
const EVENT = 'vault:cmdk-seen'

function seen(): boolean {
  try {
    return localStorage.getItem(KEY) === '1'
  } catch {
    return true
  }
}

/** Call when the quick switcher opens: the first-visit ⌘K pulse never shows again. */
export function markSwitcherSeen(): void {
  try {
    localStorage.setItem(KEY, '1')
  } catch {
    /* storage blocked */
  }
  window.dispatchEvent(new Event(EVENT))
}

/**
 * True until the visitor has opened the quick switcher once (drives
 * .hint-pulse) — but only from their first scroll or after 2s idle, so the
 * invitation never greets the first paint like a stuck focus ring.
 */
export function useFirstVisitHint(): boolean {
  const [show, setShow] = useState(() => !seen())
  const [armed, setArmed] = useState(false)
  useEffect(() => {
    const off = () => setShow(false)
    window.addEventListener(EVENT, off)
    return () => window.removeEventListener(EVENT, off)
  }, [])
  useEffect(() => {
    if (!show || armed) return
    const arm = () => setArmed(true)
    const t = window.setTimeout(arm, 2000)
    window.addEventListener('scroll', arm, { capture: true, passive: true, once: true })
    return () => {
      window.clearTimeout(t)
      window.removeEventListener('scroll', arm, { capture: true })
    }
  }, [show, armed])
  return show && armed
}

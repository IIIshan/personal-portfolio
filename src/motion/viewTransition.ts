// ─────────────────────────────────────────────────────────────────────────────
// NOTE TRANSITIONS (HI5) — one place, every navigation.
//
// The router's history is wrapped so that every *pathname* change (links,
// navigate() calls from any component, back/forward) commits inside
// document.startViewTransition. CSS (motion.css) animates only the editor
// pane: the old note fades out, the new one rises in; tabs, sidebar and
// panels swap instantly. Hash-only changes, reduced motion, hidden tabs and
// browsers without the API simply commit as before (the editor's own
// enter animation still plays there).
// ─────────────────────────────────────────────────────────────────────────────

import { flushSync } from 'react-dom'
import { UNSAFE_createBrowserHistory } from 'react-router-dom'

type BrowserHistory = ReturnType<typeof UNSAFE_createBrowserHistory>
type Listener = Parameters<BrowserHistory['listen']>[0]

interface ViewTransitionLike {
  finished: Promise<void>
}
type StartVT = (cb: () => void) => ViewTransitionLike

const RUNNING_CLASS = 'vt-running'
let inTransition = false

function startVT(): StartVT | null {
  if (typeof document === 'undefined') return null
  const start = (document as Document & { startViewTransition?: StartVT }).startViewTransition
  if (typeof start !== 'function') return null
  if (document.visibilityState !== 'visible') return null
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return null
  return start.bind(document)
}

/**
 * Run `update` (React state changes + navigation) as one view transition.
 * Navigations triggered inside it don't start a second one.
 */
export function withViewTransition(update: () => void): void {
  const start = inTransition ? null : startVT()
  if (!start) {
    update()
    return
  }
  inTransition = true
  const root = document.documentElement
  root.classList.add(RUNNING_CLASS)
  let vt: ViewTransitionLike
  try {
    vt = start(() => {
      flushSync(update)
    })
  } catch {
    inTransition = false
    root.classList.remove(RUNNING_CLASS)
    update()
    return
  }
  vt.finished
    .catch(() => undefined)
    .finally(() => {
      inTransition = false
      root.classList.remove(RUNNING_CLASS)
    })
}

/** Browser history whose listeners commit pathname changes inside a view transition. */
export function createTransitionHistory(): BrowserHistory {
  const base = UNSAFE_createBrowserHistory({ v5Compat: true })
  let lastPath = base.location.pathname

  const listen = (listener: Listener) => {
    type Update = Parameters<Listener>[0]
    let latest: Update | null = null
    let waiting = false
    return base.listen((update) => {
      const from = lastPath
      lastPath = update.location.pathname
      latest = update
      // A transition is already waiting for its snapshot: it commits the latest location.
      if (waiting) return
      if (from === lastPath || inTransition) {
        listener(update)
        return
      }
      waiting = true
      withViewTransition(() => {
        waiting = false
        if (latest) listener(latest)
      })
    })
  }

  return new Proxy(base, {
    get(target, prop, receiver) {
      if (prop === 'listen') return listen
      const value = Reflect.get(target, prop, receiver)
      return typeof value === 'function' ? value.bind(target) : value
    },
  })
}

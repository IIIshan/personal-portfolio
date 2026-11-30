import { useEffect, useRef } from 'react'
import type { RefObject } from 'react'

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * Modal focus management: moves focus inside `ref` when `active` turns on,
 * keeps Tab / Shift+Tab inside, closes on Escape, and returns focus to the
 * element that was focused before opening.
 */
export function useFocusTrap(
  ref: RefObject<HTMLElement>,
  active: boolean,
  onEscape?: () => void,
  /** Where focus lands first (e.g. the current file in a drawer); falls back to [data-autofocus], then the first control. */
  initialSelector?: string
) {
  const escRef = useRef(onEscape)
  escRef.current = onEscape

  useEffect(() => {
    if (!active) return
    const root = ref.current
    if (!root) return
    const previous = document.activeElement as HTMLElement | null

    const list = () =>
      [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
        (el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden'
      )

    const wanted = initialSelector ? root.querySelector<HTMLElement>(initialSelector) : null
    const initial =
      (wanted && wanted.getClientRects().length > 0 ? wanted : null) ??
      root.querySelector<HTMLElement>('[data-autofocus]') ??
      list()[0] ??
      root
    // Wait a frame so slide-in transitions have made the content visible, and
    // retry briefly: a drawer that is still becoming visible can refuse focus.
    let tries = 0
    let timer = 0
    const place = () => {
      initial.focus({ preventScroll: true })
      if (document.activeElement !== initial && ++tries < 6) timer = window.setTimeout(place, 50)
    }
    const raf = requestAnimationFrame(place)

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && escRef.current) {
        e.preventDefault()
        e.stopPropagation()
        escRef.current()
        return
      }
      if (e.key !== 'Tab') return
      const items = list()
      if (items.length === 0) {
        e.preventDefault()
        return
      }
      const first = items[0]
      const last = items[items.length - 1]
      if (e.shiftKey && (document.activeElement === first || !root.contains(document.activeElement))) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && (document.activeElement === last || !root.contains(document.activeElement))) {
        e.preventDefault()
        first.focus()
      }
    }

    root.addEventListener('keydown', onKey)
    return () => {
      cancelAnimationFrame(raf)
      window.clearTimeout(timer)
      root.removeEventListener('keydown', onKey)
      if (previous && document.contains(previous)) previous.focus({ preventScroll: true })
    }
  }, [active, ref])
}

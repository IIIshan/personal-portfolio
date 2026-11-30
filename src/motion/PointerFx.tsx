import { useEffect } from 'react'

/**
 * Cursor responses, delegated from one passive pointermove listener (one
 * rect read + a couple of custom properties per frame, no React renders):
 *
 * - SPOT: cards, callouts, code blocks and link cards carry a soft light that
 *   follows the mouse (--mx / --my feed a radial gradient in motion.css).
 * - MAGNET: primary buttons and contact chips lean ≤3px toward the cursor.
 *
 * Mouse only (touch gets :active press states instead) and off under
 * prefers-reduced-motion. Purely decorative.
 */
export const SPOT_SELECTOR = '.note-card, .callout, .md-link-card, .quote'
const MAGNET_SELECTOR = '.btn, .contact-chip, .contact-icon, .empty-action, [data-magnetic]'
const MAX_X = 3
const MAX_Y = 2

export default function PointerFx() {
  useEffect(() => {
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)')
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
    let raf = 0
    let x = 0
    let y = 0
    let target: Element | null = null
    let magnet: HTMLElement | null = null

    const release = () => {
      if (magnet) magnet.style.translate = ''
      magnet = null
    }

    const frame = () => {
      raf = 0
      if (!target || !target.isConnected) {
        release()
        return
      }
      const spot = target.closest<HTMLElement>(SPOT_SELECTOR)
      if (spot) {
        const r = spot.getBoundingClientRect()
        spot.style.setProperty('--mx', `${Math.round(x - r.left)}px`)
        spot.style.setProperty('--my', `${Math.round(y - r.top)}px`)
      }
      const m = target.closest<HTMLElement>(MAGNET_SELECTOR)
      if (m !== magnet) release()
      if (m && !(m as HTMLButtonElement).disabled) {
        magnet = m
        // Measure without our own offset so the pull doesn't feed back on itself.
        const r = m.getBoundingClientRect()
        const [ox, oy] = (m.style.translate || '0px 0px').split(' ').map((v) => parseFloat(v) || 0)
        const cx = r.left - ox + r.width / 2
        const cy = r.top - oy + r.height / 2
        const dx = Math.max(-1, Math.min(1, (x - cx) / (r.width / 2)))
        const dy = Math.max(-1, Math.min(1, (y - cy) / (r.height / 2)))
        m.style.translate = `${(dx * MAX_X).toFixed(2)}px ${(dy * MAX_Y).toFixed(2)}px`
      }
    }

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || !fine.matches || reduce.matches) return
      x = e.clientX
      y = e.clientY
      target = e.target instanceof Element ? e.target : null
      if (!raf) raf = requestAnimationFrame(frame)
    }
    const onLeave = () => {
      target = null
      release()
    }

    document.addEventListener('pointermove', onMove, { passive: true })
    document.documentElement.addEventListener('pointerleave', onLeave)
    window.addEventListener('blur', onLeave)
    return () => {
      if (raf) cancelAnimationFrame(raf)
      release()
      document.removeEventListener('pointermove', onMove)
      document.documentElement.removeEventListener('pointerleave', onLeave)
      window.removeEventListener('blur', onLeave)
    }
  }, [])

  return null
}

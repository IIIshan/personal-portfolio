import { useEffect, useRef } from 'react'
import { useShell } from '../shell/ShellContext'
import { prefersReducedMotion } from '../hooks/useMediaQuery'
import { Icon } from '../components/icons'

const R = 16
const CIRC = 2 * Math.PI * R

/**
 * A 2px reading-progress line under the view header and a "back to top"
 * button whose ring fills as you read. Only on notes long enough to need them
 * (> 1.6 screens). On phones the button appears only while scrolling back up.
 * Scroll work writes transforms directly — no React renders.
 */
export default function ReadingProgress() {
  const { scrollRef, meta, isEmpty, isMobile } = useShell()
  const lineRef = useRef<HTMLDivElement>(null)
  const barRef = useRef<HTMLDivElement>(null)
  const topRef = useRef<HTMLButtonElement>(null)
  const ringRef = useRef<SVGCircleElement>(null)

  useEffect(() => {
    const el = scrollRef.current
    if (!el) return
    let raf = 0
    // Phones: the button would sit on the text, so it only shows while the
    // reader is heading back up (and hides again once they read on).
    let lastTop = el.scrollTop
    let up = 0
    let down = 0
    let wantsUp = false
    const update = () => {
      raf = 0
      const max = el.scrollHeight - el.clientHeight
      const long = el.scrollHeight > el.clientHeight * 1.6
      const p = max > 0 ? Math.min(1, Math.max(0, el.scrollTop / max)) : 0
      lineRef.current?.classList.toggle('is-on', long)
      if (barRef.current) barRef.current.style.transform = `scaleX(${p.toFixed(4)})`
      const dy = el.scrollTop - lastTop
      lastTop = el.scrollTop
      if (dy < 0) {
        up -= dy
        down = 0
        if (up > 32) wantsUp = true
      } else if (dy > 0) {
        down += dy
        up = 0
        if (down > 48) wantsUp = false
      }
      const deep = el.scrollTop > el.clientHeight * (isMobile ? 1.5 : 0.9)
      topRef.current?.classList.toggle('is-on', long && deep && (!isMobile || wantsUp))
      if (ringRef.current) ringRef.current.style.strokeDashoffset = `${(CIRC * (1 - p)).toFixed(2)}`
    }
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update)
    }
    update()
    el.addEventListener('scroll', schedule, { passive: true })
    const ro = new ResizeObserver(schedule)
    ro.observe(el)
    if (el.firstElementChild) ro.observe(el.firstElementChild)
    return () => {
      if (raf) cancelAnimationFrame(raf)
      el.removeEventListener('scroll', schedule)
      ro.disconnect()
    }
  }, [scrollRef, meta.key, isEmpty, isMobile])

  const toTop = () => {
    const el = scrollRef.current
    if (!el) return
    el.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
    // Keyboard reading restarts from the note's title.
    const title = document.getElementById('note-title')
    if (title && el.contains(title)) {
      if (!title.hasAttribute('tabindex')) title.setAttribute('tabindex', '-1')
      title.focus({ preventScroll: true })
    } else el.focus({ preventScroll: true })
  }

  return (
    <div className={`motion-chrome tone-${meta.tone}`}>
      <div className="read-progress" ref={lineRef} aria-hidden="true">
        <div className="read-progress-bar" ref={barRef} />
      </div>
      <button type="button" className="to-top" ref={topRef} onClick={toTop} aria-label="Back to top" title="Back to top">
        <svg className="to-top-ring" viewBox="0 0 36 36" aria-hidden="true" focusable="false">
          <circle className="to-top-track" cx="18" cy="18" r={R} />
          <circle
            className="to-top-fill"
            ref={ringRef}
            cx="18"
            cy="18"
            r={R}
            strokeDasharray={CIRC.toFixed(2)}
            strokeDashoffset={CIRC.toFixed(2)}
          />
        </svg>
        <Icon name="arrow-up" size={16} />
      </button>
    </div>
  )
}

import { useCallback, useEffect, useRef, useState } from 'react'
import { VAULT, ALL_LINKS } from '../../vault/notes'
import { getGraph } from '../../vault/graph'
import { plural } from '../../vault/slug'
import { Icon } from '../icons'
import './BootSequence.css'

const SESSION_KEY = 'boot-shown'
const CHAR_MS = 4 // typing speed (whole log ≈ 1.2s)
const LINE_GAP_MS = 60
const HOLD_MS = 200 // the "mounted" line rests before the exit
const EXIT_MS = 300

// Every number is computed from the vault index.
const LINES = [
  `mounting vault "${VAULT.title}"…`,
  `indexing ${plural(VAULT.notes, 'note')} · ${plural(VAULT.tags, 'tag')}…`,
  `resolving ${plural(ALL_LINKS.length, 'wikilink')} · graph ${plural(getGraph(true).nodes.length, 'node')}…`,
]
const DONE = `vault mounted · ${plural(VAULT.notes, 'note')}`

// Start time of each line, then when the final line lands.
const STARTS = LINES.reduce<number[]>((acc, _line, i) => {
  acc.push(i === 0 ? 120 : acc[i - 1] + LINES[i - 1].length * CHAR_MS + LINE_GAP_MS)
  return acc
}, [])
const TYPED_END = STARTS[STARTS.length - 1] + LINES[LINES.length - 1].length * CHAR_MS
const DONE_AT = TYPED_END + LINE_GAP_MS
const TOTAL_CHARS = LINES.reduce((n, l) => n + l.length, 0)

const MODIFIERS = new Set(['Shift', 'Control', 'Alt', 'Meta', 'CapsLock'])

/**
 * One-time boot log (HI7): the vault glyph, three typed lines with a progress
 * rule, then "✓ vault mounted". On exit the backdrop dissolves into the
 * workspace while the glyph flies to its place in the sidebar. ≈1.2s, home page only,
 * mounted when sessionStorage 'boot-shown' is unset and reduced motion is off
 * (App decides). Any click, tap or key skips it.
 */
export default function BootSequence({ onDone }: { onDone: () => void }) {
  const [t, setT] = useState(0)
  const [exiting, setExiting] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const glyphRef = useRef<HTMLDivElement>(null)
  const doneRef = useRef(onDone)
  doneRef.current = onDone

  const skip = useCallback(() => setExiting(true), [])

  // One clock drives the typing, the progress rule and the final line.
  useEffect(() => {
    let raf = 0
    const t0 = performance.now()
    const tick = (now: number) => {
      const el = now - t0
      setT(el)
      if (el >= DONE_AT + HOLD_MS) {
        setExiting(true)
        return
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    ref.current?.focus({ preventScroll: true })
    return () => cancelAnimationFrame(raf)
  }, [])

  useEffect(() => {
    if (!exiting) return
    // FLIP: send the glyph to the sidebar's vault glyph when that is on screen.
    const glyph = glyphRef.current
    const target = [...document.querySelectorAll<HTMLElement>('[data-vault-glyph]')].find((el) => {
      const r = el.getBoundingClientRect()
      return r.width > 0 && r.left >= 0 && r.top >= 0 && r.bottom <= window.innerHeight && getComputedStyle(el).visibility !== 'hidden'
    })
    if (glyph && target) {
      const a = glyph.getBoundingClientRect()
      const b = target.getBoundingClientRect()
      const s = b.width / a.width
      const dx = b.left + b.width / 2 - (a.left + a.width / 2)
      const dy = b.top + b.height / 2 - (a.top + a.height / 2)
      glyph.style.transform = `translate(${dx}px, ${dy}px) scale(${s})`
      glyph.classList.add('is-flying')
    }
    const timer = window.setTimeout(() => {
      try {
        sessionStorage.setItem(SESSION_KEY, '1')
      } catch {
        /* storage blocked — the boot simply shows again next load */
      }
      doneRef.current()
    }, EXIT_MS)
    return () => window.clearTimeout(timer)
  }, [exiting])

  const typed = LINES.map((line, i) => line.slice(0, Math.max(0, Math.floor((t - STARTS[i]) / CHAR_MS))))
  const typedChars = typed.reduce((n, l) => n + l.length, 0)
  const done = t >= DONE_AT
  const progress = done ? 1 : typedChars / TOTAL_CHARS
  const current = typed.findIndex((l, i) => l.length < LINES[i].length)

  return (
    <div
      ref={ref}
      className={`boot${exiting ? ' boot--exit' : ''}`}
      role="button"
      tabIndex={0}
      aria-label="Loading the vault — press any key or tap to skip"
      onPointerDown={skip}
      onKeyDown={(e) => {
        if (!MODIFIERS.has(e.key)) {
          e.preventDefault()
          skip()
        }
      }}
    >
      <div className="boot-col" aria-hidden="true">
        <div className="boot-glyph" ref={glyphRef}>
          <Icon name="vault" size={28} />
        </div>
        <div className="boot-log">
          {typed.map((text, i) =>
            text.length > 0 ? (
              <div key={i} className="boot-line">
                <span className="boot-prompt">›</span>
                <span>
                  {text}
                  {i === current && <span className="boot-caret" />}
                </span>
              </div>
            ) : null
          )}
          {done && (
            <div className="boot-line boot-line--ready">
              <span className="boot-prompt">✓</span>
              <span>{DONE}</span>
            </div>
          )}
        </div>
        <div className="boot-bar">
          <div className="boot-bar-fill" style={{ transform: `scaleX(${progress})` }} />
        </div>
      </div>
      <div className="boot-hint" aria-hidden="true">
        press any key or tap to skip
      </div>
    </div>
  )
}

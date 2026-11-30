import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useFocusTrap } from '../hooks/useFocusTrap'
import { Icon } from '../components/icons'
import { GO, SHORTCUT_GROUPS } from './keymap'
import './Shortcuts.css'

const TYPING = 'input, textarea, select, [contenteditable]:not([contenteditable="false"])'
const CHORD_MS = 1400

/** A chord rendered as keycaps: ['G', 'H'] → <kbd>G</kbd><kbd>H</kbd>. */
export function Keys({ keys, className = '' }: { keys: string[]; className?: string }) {
  return (
    <span className={`kbd-seq ${className}`.trim()}>
      {keys.map((k, i) => (
        <kbd key={i}>{k}</kbd>
      ))}
    </span>
  )
}

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  openPalette: () => void
}

/**
 * Global single-key shortcuts (never while typing or with a dialog open):
 *   /  quick switcher · ?  this list · g + letter  go somewhere (a which-key
 *   hint lists the letters while the chord is pending).
 */
export default function Shortcuts({ open, onOpenChange, openPalette }: Props) {
  const navigate = useNavigate()
  const [chord, setChord] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useFocusTrap(ref, open, () => onOpenChange(false))

  useEffect(() => {
    let timer = 0
    let pending = false
    const end = () => {
      pending = false
      window.clearTimeout(timer)
      setChord(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return
      const t = e.target instanceof HTMLElement ? e.target : null
      if (t?.closest(TYPING)) return
      if (document.querySelector('[aria-modal="true"]')) return
      if (pending) {
        const hit = GO.find((g) => g.key === e.key.toLowerCase())
        end()
        if (hit) {
          e.preventDefault()
          navigate(hit.path)
        }
        return
      }
      if (e.key === 'g' && !e.shiftKey) {
        pending = true
        setChord(true)
        timer = window.setTimeout(end, CHORD_MS)
      } else if (e.key === '/') {
        e.preventDefault()
        openPalette()
      } else if (e.key === '?') {
        e.preventDefault()
        onOpenChange(true)
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      window.clearTimeout(timer)
    }
  }, [navigate, openPalette, onOpenChange])

  return (
    <>
      {chord && (
        <div className="which-key" role="status" aria-live="polite">
          <kbd>g</kbd>
          <span className="which-key-arrow" aria-hidden="true">
            →
          </span>
          {GO.map((g) => (
            <span key={g.key} className="which-key-item">
              <kbd>{g.key}</kbd>
              {g.label}
            </span>
          ))}
        </div>
      )}
      {open && (
        <div className="sc-backdrop" onMouseDown={() => onOpenChange(false)}>
          <div
            ref={ref}
            className="sc"
            role="dialog"
            aria-modal="true"
            aria-labelledby="sc-title"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="sc-head">
              <h2 id="sc-title" className="sc-title">
                <Icon name="keyboard" size={16} />
                Keyboard shortcuts
              </h2>
              <button
                type="button"
                className="icon-btn"
                aria-label="Close"
                onClick={() => onOpenChange(false)}
                data-autofocus
              >
                <Icon name="close" size={16} />
              </button>
            </div>
            <div className="sc-body">
              {SHORTCUT_GROUPS.map((g) => (
                <section key={g.title} className="sc-group" aria-label={g.title}>
                  <h3 className="sc-group-title">{g.title}</h3>
                  <dl className="sc-rows">
                    {g.rows.map((r, i) => (
                      <div key={i} className="sc-row">
                        <dt>{r.label}</dt>
                        <dd>
                          <Keys keys={r.keys} />
                        </dd>
                      </div>
                    ))}
                  </dl>
                </section>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  )
}

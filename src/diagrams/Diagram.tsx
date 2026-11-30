import { Suspense, lazy, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import './diagrams.css'
import { DIAGRAM_META, NARROW_BELOW } from './meta'
import { jumpedRecently } from '../motion/jump'

const DiagramArt = lazy(() => import('./DiagramArt'))

type Phase = 'static' | 'armed' | 'drawn'
type Zoom = { w: number; h: number; scale: number; style: CSSProperties }

/** Text properties a cloned SVG inherits from its ancestors on the page and
 *  would otherwise lose when it is moved out to <body>. Copying them keeps
 *  the enlarged drawing's label metrics identical to the inline one. */
const INHERITED_TEXT = [
  'direction',
  'font-family',
  'font-size',
  'font-style',
  'font-stretch',
  'font-weight',
  'font-kerning',
  'font-feature-settings',
  'font-variation-settings',
  'font-optical-sizing',
  'font-variant',
  'font-variant-ligatures',
  'font-variant-caps',
  'font-variant-numeric',
  'letter-spacing',
  'word-spacing',
  'text-transform',
  'text-rendering',
  'writing-mode',
  '-webkit-font-smoothing',
] as const

function reducedMotion() {
  return typeof window === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/**
 * First-render guess at the figure's width, so a phone builds only its stacked
 * layout (the ResizeObserver corrects it before paint if the guess is off).
 * Below 768px the note runs full width minus its ~20px gutters.
 */
function guessWidth(): number | null {
  if (typeof window === 'undefined') return null
  return window.innerWidth < 768 ? window.innerWidth - 40 : null
}

/**
 * A blog diagram: <figure role="img"> whose aria-label states the takeaway.
 * Picks the wide or stacked layout from its own width (ResizeObserver),
 * reserves that layout's exact height up front, builds the drawing only when
 * it comes within ~a screen of the viewport, and draws it on once as it
 * enters (reduced motion, or arriving by a jump = already drawn).
 * A small "redraw" button (outside the role="img" figure) replays it.
 *
 * Clicking the drawing opens it full screen. The enlarged view is the *same*
 * rendered SVG, cloned and scaled with a transform — re-rendering the sketch at
 * a different size recalculates its label positions and the labels collide.
 */
export default function Diagram({ id, caption, n }: { id: string; caption: string; n?: number }) {
  const meta = DIAGRAM_META[id]
  const ref = useRef<HTMLElement>(null)
  const [width, setWidth] = useState<number | null>(guessWidth)
  const [near, setNear] = useState(false)
  const [phase, setPhase] = useState<Phase>('static')
  const [motion, setMotion] = useState(false)
  const [replay, setReplay] = useState(0)
  const [zoom, setZoom] = useState<Zoom | null>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const openerRef = useRef<HTMLElement | null>(null)
  const cloneHostRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    setWidth(el.clientWidth)
    const ro = new ResizeObserver(([e]) => setWidth(Math.round(e.contentRect.width)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // Build the drawing (rough.js) only when it is about to be needed.
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (typeof IntersectionObserver === 'undefined') {
      setNear(true)
      return
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setNear(true)
          io.disconnect()
        }
      },
      { rootMargin: '800px 0px' }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  // Arm before first paint (no flash), draw on as it scrolls into view.
  useLayoutEffect(() => {
    const el = ref.current
    if (!el || reducedMotion() || typeof IntersectionObserver === 'undefined') return
    setMotion(true)
    setPhase('armed')
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          // Passed (or landed on) during an outline/palette jump: just be there.
          setPhase(jumpedRecently() ? 'static' : 'drawn')
          io.disconnect()
        }
      },
      { threshold: 0, rootMargin: '0px 0px -10% 0px' }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  // Replay: drop back to "armed" for one frame so every CSS animation restarts.
  useEffect(() => {
    if (!replay) return
    setPhase('armed')
    let raf2 = 0
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => setPhase('drawn'))
    })
    return () => {
      cancelAnimationFrame(raf1)
      cancelAnimationFrame(raf2)
    }
  }, [replay])

  // Copy the live SVG into the overlay, then scale it with a transform so the
  // drawing is identical to the one on the page, only bigger.
  useEffect(() => {
    if (!zoom) return
    const host = cloneHostRef.current
    const src = ref.current?.querySelector('.dg-svg')
    if (host && src) host.replaceChildren(src.cloneNode(true))
  }, [zoom])

  // Overlay behaviour: lock scrolling, close on Escape, restore focus.
  useEffect(() => {
    if (!zoom) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        setZoom(null)
        return
      }
      // The close button is the dialog's only control: keep Tab inside it.
      if (e.key === 'Tab') {
        e.preventDefault()
        closeRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
      openerRef.current?.focus()
    }
  }, [zoom])

  const openZoom = (opener: HTMLElement) => {
    const svg = ref.current?.querySelector('.dg-svg')
    if (!svg) return
    const r = svg.getBoundingClientRect()
    if (!r.width || !r.height) return
    openerRef.current = opener
    // Leave room for the overlay's padding and the panel's own padding/border
    // (the CSS narrows both on phones).
    const padX = window.innerWidth <= 600 ? 38 : 98
    const scale = Math.min(
      1.8,
      (window.innerWidth - padX) / r.width,
      (window.innerHeight * 0.72) / r.height
    )
    // The clone leaves the figure's cascade (the `dg` class restores its colour
    // tokens); carry over the inherited text metrics so its labels lay out
    // exactly as they do on the page.
    const cs = getComputedStyle(svg)
    const style: Record<string, string> = {}
    for (const prop of INHERITED_TEXT) {
      const key = prop.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase())
      style[key] = cs.getPropertyValue(prop)
    }
    setZoom({ w: r.width, h: r.height, scale: Math.max(1, scale), style: style as CSSProperties })
  }

  if (!meta) return null
  const narrow = width !== null && width < NARROW_BELOW
  const size = narrow ? meta.narrow : meta.wide
  const spacer = <div className="dg-spacer" style={{ aspectRatio: `${size[0]} / ${size[1]}` }} />

  return (
    <div className={`dg-wrap${motion ? ' dg-wrap--motion' : ''}`}>
      <figure
        ref={ref}
        className={`dg dg--${phase}${narrow ? ' dg--narrow' : ''}`}
        role="img"
        aria-label={meta.label}
        data-diagram={id}
      >
        <div className="dg-canvas">
          {near ? (
            <Suspense fallback={spacer}>
              <DiagramArt id={id} narrow={narrow} size={size} />
            </Suspense>
          ) : (
            spacer
          )}
          {near && (
            <button
              type="button"
              className="dg-open"
              aria-label={n !== undefined ? `Open figure ${n} full screen` : 'Open diagram full screen'}
              onClick={(e) => openZoom(e.currentTarget)}
            />
          )}
        </div>
        <figcaption className="dg-cap">
          {n !== undefined && <span className="dg-cap-n">fig. {n}</span>}
          <span>{caption}</span>
        </figcaption>
      </figure>
      {motion && (
        <button
          type="button"
          className="dg-replay"
          onClick={() => setReplay((r) => r + 1)}
          aria-label={n !== undefined ? `Redraw figure ${n}` : 'Redraw diagram'}
          title="Redraw"
        >
          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false">
            <path d="M20 11a8 8 0 1 0-2.34 5.66" />
            <path d="M20 4v7h-7" />
          </svg>
        </button>
      )}
      {zoom &&
        createPortal(
          <div
            className="dg-modal"
            role="dialog"
            aria-modal="true"
            aria-label={n !== undefined ? `Figure ${n}: ${caption}` : `Diagram: ${caption}`}
            onClick={(e) => {
              if (e.target === e.currentTarget) setZoom(null)
            }}
          >
            <button
              ref={closeRef}
              type="button"
              className="dg-modal-close"
              onClick={() => setZoom(null)}
              aria-label="Close figure"
            >
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
            <div className="dg-modal-inner">
              <div
                className="dg-modal-art"
                style={{ width: zoom.w * zoom.scale, height: zoom.h * zoom.scale }}
              >
                <div
                  className="dg dg-modal-scale"
                  ref={cloneHostRef}
                  style={{ width: zoom.w, height: zoom.h, transform: `scale(${zoom.scale})`, ...zoom.style }}
                />
              </div>
              <p className="dg-modal-cap">
                {n !== undefined && <span className="dg-cap-n">fig. {n} </span>}
                {caption}
              </p>
            </div>
          </div>,
          document.body
        )}
    </div>
  )
}

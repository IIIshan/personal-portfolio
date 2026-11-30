import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { GraphEdge, GraphTone, PlacedNode } from '../../vault/graph'
import { labelAt, labelHideCost, placeLabels } from '../../vault/graph'
import { plural } from '../../vault/slug'
import { Icon } from '../../components/icons'
import { GraphSim, DEFAULT_FORCES } from './sim'
import type { SimForces } from './sim'
import './GraphCanvas.css'

/**
 * The vault graph on a <canvas>: a spring simulation tied to the
 * deterministic layout (see sim.ts), drawn every frame while it moves and
 * idle otherwise. One component serves the full graph view (pan, zoom,
 * drag, settings) and the small local graphs (fixed view, morphs between
 * notes). Every node it draws is also reachable as a plain link elsewhere —
 * the canvas is a picture with handles, never the only way in.
 */

export interface GraphCanvasHandle {
  zoomBy: (factor: number) => void
  reset: () => void
  replay: () => void
}

export interface NodeInfo {
  title: string
  meta: string
  /** Human title for the touch selection card ("Docker Deep Dive"); falls back to title. */
  name?: string
}

interface Props {
  nodes: PlacedNode[]
  edges: GraphEdge[]
  neighbors: ReadonlyMap<string, ReadonlySet<string>>
  width: number
  height: number
  ariaLabel: string
  onOpen: (node: PlacedNode) => void
  describe: (node: PlacedNode) => NodeInfo
  /** Highlight from outside (index list focus). */
  highlight?: string | null
  onHighlight?: (id: string | null) => void
  /** The local graph's own note: haloed, never opens. */
  centerId?: string
  panZoom?: boolean
  labels?: boolean
  arrows?: boolean
  forces?: SimForces
  /** Bloom from the centre on first paint (otherwise appear settled). */
  bloom?: boolean
  /** Extra content inside the stage (overlays positioned by the parent). */
  children?: ReactNode
  className?: string
  /** Where the touch selection card sits. */
  cardPlacement?: 'bottom' | 'below'
  /** Multiplier on node radii (big canvases draw bigger dots). */
  nodeScale?: number
  /** Label #tags at rest (off in tight spaces: they appear when lit). */
  tagLabels?: boolean
}

const TONES: GraphTone[] = ['profile', 'stack', 'project', 'blog', 'tag']
const K_MIN = 0.35
const K_MAX = 4

interface Palette {
  tone: Record<GraphTone, string>
  edge: string
  surface: string
  label: string
  labelMuted: string
  labelStrong: string
  font: string
  glow: number
}

function readPalette(el: HTMLElement): Palette {
  const cs = getComputedStyle(el)
  const v = (name: string, fallback: string) => cs.getPropertyValue(name).trim() || fallback
  return {
    tone: Object.fromEntries(TONES.map((t) => [t, v(`--g-${t}`, '#888')])) as Record<GraphTone, string>,
    edge: v('--g-edge', '#3c3c42'),
    surface: v('--g-surface', v('--bg-base', '#030303')),
    label: v('--fg-secondary', '#a6a6a6'),
    labelMuted: v('--fg-muted', '#8c8c8c'),
    labelStrong: v('--fg-pure', '#ffffff'),
    font: v('--font-mono', 'monospace'),
    glow: Number(v('--glow-k', '1')) || 0,
  }
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

const GraphCanvas = forwardRef<GraphCanvasHandle, Props>(function GraphCanvas(
  {
    nodes,
    edges,
    neighbors,
    width,
    height,
    ariaLabel,
    onOpen,
    describe,
    highlight = null,
    onHighlight,
    centerId,
    panZoom = false,
    labels = true,
    arrows = false,
    forces = DEFAULT_FORCES,
    bloom = true,
    children,
    className,
    cardPlacement = 'bottom',
    nodeScale = 1,
    tagLabels = true,
  },
  ref
) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const tipRef = useRef<HTMLDivElement>(null)
  const simRef = useRef(new GraphSim())
  const view = useRef({ k: 1, tx: 0, ty: 0 })
  const viewTarget = useRef<{ k: number; tx: number; ty: number } | null>(null)
  const palette = useRef<Palette | null>(null)
  const dims = useRef(new Map<string, number>())
  const raf = useRef(0)
  const last = useRef(0)
  const first = useRef(true)
  const [hover, setHover] = useState<string | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const hoverRef = useRef<string | null>(null)
  const selectedRef = useRef<string | null>(null)
  hoverRef.current = hover
  selectedRef.current = selected

  // Everything the frame loop reads lives in a ref so the loop never restarts.
  const live = useRef({ nodes, edges, neighbors, width, height, centerId, labels, arrows, highlight, nodeScale, tagLabels })
  live.current = { nodes, edges, neighbors, width, height, centerId, labels, arrows, highlight, nodeScale, tagLabels }
  const placedById = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes])
  const placedRef = useRef(placedById)
  placedRef.current = placedById
  /**
   * Full graph only: label spots re-solved against what is actually on screen
   * (after the settle, a drag, a zoom), since the layout's own placement only
   * knew the resting picture at zoom 1. Cleared when the data changes.
   */
  const labelFix = useRef<Map<string, { slot: number; shift: number; labelHidden: boolean }> | null>(null)
  const labelOf = (id: string) => {
    const p = placedRef.current.get(id)
    const fix = labelFix.current?.get(id)
    return p && fix ? { ...p, ...fix } : p
  }

  const focusId = () => hoverRef.current ?? selectedRef.current ?? live.current.highlight

  // ─── drawing ──────────────────────────────────────────────────────────────

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    const pal = palette.current
    if (!canvas || !pal) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const { width: w, height: h, edges: es, neighbors: nb, centerId: cid } = live.current
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, w, h)
    const sim = simRef.current
    const { k, tx, ty } = view.current
    const rk = Math.sqrt(Math.min(Math.max(k, 0.6), 2.4)) * live.current.nodeScale
    const sx = (x: number) => x * k + tx
    const sy = (y: number) => y * k + ty
    const f = focusId()
    const near = f ? nb.get(f) : undefined
    const focusNode = f ? placedRef.current.get(f) : undefined
    const focusTone = focusNode ? pal.tone[focusNode.tone] : pal.edge
    const dimOf = (id: string) => dims.current.get(id) ?? 1

    // edges
    ctx.lineCap = 'round'
    for (const e of es) {
      const a = sim.byId.get(e.a)
      const b = sim.byId.get(e.b)
      if (!a || !b) continue
      const on = !!f && (e.a === f || e.b === f)
      const alpha = Math.min(a.alpha, b.alpha) * Math.min(dimOf(e.a), dimOf(e.b))
      if (alpha < 0.01) continue
      const x1 = sx(a.x)
      const y1 = sy(a.y)
      const x2 = sx(b.x)
      const y2 = sy(b.y)
      ctx.globalAlpha = on ? Math.max(alpha, 0.95) : alpha * (f ? 0.6 : 1)
      ctx.strokeStyle = on ? focusTone : pal.edge
      ctx.lineWidth = on ? 1.5 : e.kind === 'folder' ? 1.4 : 1
      ctx.beginPath()
      ctx.moveTo(x1, y1)
      ctx.lineTo(x2, y2)
      ctx.stroke()
      if (live.current.arrows) {
        const d = Math.hypot(x2 - x1, y2 - y1)
        if (d < 24) continue
        const ux = (x2 - x1) / d
        const uy = (y2 - y1) / d
        const head = (hx: number, hy: number, dx: number, dy: number, r: number) => {
          const px = hx - dx * (r + 3)
          const py = hy - dy * (r + 3)
          ctx.beginPath()
          ctx.moveTo(px, py)
          ctx.lineTo(px - dx * 6 - dy * 3.2, py - dy * 6 + dx * 3.2)
          ctx.lineTo(px - dx * 6 + dy * 3.2, py - dy * 6 - dx * 3.2)
          ctx.closePath()
          ctx.fillStyle = on ? focusTone : pal.edge
          ctx.fill()
        }
        if (e.dir !== -1) head(x2, y2, ux, uy, b.r * rk)
        if (e.dir !== 1) head(x1, y1, -ux, -uy, a.r * rk)
      }
    }

    // nodes
    for (const n of sim.nodes) {
      const p = placedRef.current.get(n.id)
      if (!p) continue
      const alpha = n.alpha * dimOf(n.id)
      if (alpha < 0.01) continue
      const active = n.id === f
      const r = n.r * rk * (active ? 1.25 : 1)
      const x = sx(n.x)
      const y = sy(n.y)
      const tone = pal.tone[p.tone]
      ctx.globalAlpha = alpha
      if (n.id === cid) {
        ctx.beginPath()
        ctx.arc(x, y, r + 5, 0, Math.PI * 2)
        ctx.strokeStyle = tone
        ctx.lineWidth = 1.5
        ctx.globalAlpha = alpha * 0.5
        ctx.stroke()
        ctx.globalAlpha = alpha
      }
      // 2px surface ring keeps a dot legible where it crosses a link; it
      // stays opaque on dimmed nodes so faint dots never show links through
      ctx.globalAlpha = Math.min(1, n.alpha * 1.5)
      ctx.beginPath()
      ctx.arc(x, y, r + 2, 0, Math.PI * 2)
      ctx.fillStyle = pal.surface
      ctx.fill()
      ctx.globalAlpha = alpha
      if (active && pal.glow > 0) {
        ctx.shadowColor = tone
        ctx.shadowBlur = 14 * pal.glow
      }
      ctx.beginPath()
      if (p.kind === 'folder') {
        ctx.arc(x, y, Math.max(1, r - 1.25), 0, Math.PI * 2)
        ctx.lineWidth = 2.5
        ctx.strokeStyle = tone
        ctx.stroke()
      } else {
        ctx.arc(x, y, r, 0, Math.PI * 2)
        ctx.fillStyle = tone
        ctx.fill()
      }
      ctx.shadowBlur = 0
      ctx.shadowColor = 'transparent'
    }

    // labels — constant 12px on screen; tags fade out as you zoom out
    ctx.font = `400 12px ${pal.font}`
    ctx.lineJoin = 'round'
    ctx.textBaseline = 'alphabetic'
    for (const n of sim.nodes) {
      const p = labelOf(n.id)
      if (!p) continue
      const isFocus = n.id === f
      const isNear = !!near?.has(n.id)
      const lit = isFocus || isNear
      let a = n.alpha * dimOf(n.id)
      if (!lit) {
        if (!live.current.labels && n.id !== cid) continue
        if (p.kind === 'tag' && !live.current.tagLabels) continue
        if (p.kind === 'tag') a *= smooth(0.62, 0.9, k)
        if (p.labelHidden) a *= smooth(1.4, 1.8, k)
      }
      if (a < 0.02) continue
      const r = n.r * rk * (isFocus ? 1.25 : 1)
      const at = labelAt(p.slot, sx(n.x), sy(n.y), r, p.shift)
      ctx.globalAlpha = a
      ctx.textAlign = at.anchor === 'middle' ? 'center' : at.anchor === 'start' ? 'left' : 'right'
      ctx.font = `${n.id === cid ? 600 : lit ? 500 : 400} 12px ${pal.font}`
      ctx.strokeStyle = pal.surface
      ctx.lineWidth = 4
      ctx.strokeText(p.label, at.x, at.y)
      ctx.fillStyle = lit || n.id === cid ? pal.labelStrong : p.kind === 'tag' ? pal.labelMuted : pal.label
      ctx.fillText(p.label, at.x, at.y)
    }
    ctx.globalAlpha = 1

    // tooltip follows its node while the graph moves
    const tip = tipRef.current
    if (tip) {
      const id = hoverRef.current
      const n = id ? sim.byId.get(id) : undefined
      if (n) {
        const x = Math.min(Math.max(sx(n.x), 120), w - 120)
        const y = sy(n.y) - n.r * rk * 1.25 - 12
        tip.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`
      }
    }
  }, [])

  const relabel = useCallback(() => {
    if (!panZoom) return
    const sim = simRef.current
    const { width: w, height: h } = live.current
    const { k, tx, ty } = view.current
    const rk = Math.sqrt(Math.min(Math.max(k, 0.6), 2.4)) * live.current.nodeScale
    const onScreen = []
    const prefer = new Map<string, number>()
    for (const n of sim.nodes) {
      const p = placedRef.current.get(n.id)
      if (!p || n.leaving) continue
      onScreen.push({ ...p, px: n.x * k + tx, py: n.y * k + ty, r: n.r * rk })
      prefer.set(n.id, labelFix.current?.get(n.id)?.slot ?? p.slot)
    }
    const solved = placeLabels(onScreen, w, h, { prefer, hideCost: labelHideCost(w) })
    labelFix.current = new Map([...solved].map(([id, q]) => [id, { slot: q.slot, shift: q.shift, labelHidden: q.labelHidden }]))
    draw()
  }, [panZoom, draw])
  const relabelTimer = useRef(0)
  const relabelSoon = useCallback(() => {
    window.clearTimeout(relabelTimer.current)
    relabelTimer.current = window.setTimeout(relabel, 160)
  }, [relabel])
  useEffect(() => () => window.clearTimeout(relabelTimer.current), [])

  // ─── frame loop ───────────────────────────────────────────────────────────

  const tick = useCallback(
    (t: number) => {
      const dt = Math.min(2, Math.max(0.5, (t - last.current) / 16.67))
      last.current = t
      const sim = simRef.current
      let busy = false
      if (!reducedMotion()) {
        sim.step(dt)
        busy = sim.restless
      }
      // view tween (zoom buttons, reset)
      const vt = viewTarget.current
      if (vt) {
        const v = view.current
        const e = Math.min(1, 0.22 * dt)
        v.k += (vt.k - v.k) * e
        v.tx += (vt.tx - v.tx) * e
        v.ty += (vt.ty - v.ty) * e
        if (Math.abs(vt.k - v.k) < 0.002 && Math.abs(vt.tx - v.tx) < 0.3 && Math.abs(vt.ty - v.ty) < 0.3) {
          Object.assign(v, vt)
          viewTarget.current = null
        } else busy = true
      }
      // highlight dimming eases instead of snapping
      const f = focusId()
      const near = f ? live.current.neighbors.get(f) : undefined
      for (const n of sim.nodes) {
        const target = !f || n.id === f || near?.has(n.id) ? 1 : 0.14
        const cur = dims.current.get(n.id) ?? 1
        const next = reducedMotion() ? target : cur + (target - cur) * Math.min(1, 0.28 * dt)
        dims.current.set(n.id, Math.abs(next - target) < 0.01 ? target : next)
        if (next !== target) busy = true
      }
      draw()
      raf.current = busy ? requestAnimationFrame(tick) : 0
      // came to rest: re-solve labels for the picture as it now stands
      if (!busy) relabelSoon()
    },
    [draw, relabelSoon]
  )

  const wake = useCallback(() => {
    if (raf.current) return
    last.current = performance.now()
    raf.current = requestAnimationFrame(tick)
  }, [tick])

  useEffect(() => () => {
    cancelAnimationFrame(raf.current)
    // Reset the handle: StrictMode remounts the effect after an unmount, and a
    // stale non-zero id makes wake() think a frame is already pending, so the
    // loop never restarts and the canvas stays blank.
    raf.current = 0
  }, [])

  // ─── data → simulation ───────────────────────────────────────────────────

  useEffect(() => {
    const sim = simRef.current
    labelFix.current = null
    const prevPos = new Map(sim.nodes.map((n) => [n.id, { x: n.x, y: n.y }]))
    sim.setData(
      nodes.map((n) => ({ id: n.id, ax: n.px, ay: n.py, r: n.r })),
      edges.map((e) => ({ a: e.a, b: e.b })),
      (id) => {
        // new nodes sprout from a neighbour that is already on screen
        for (const nb of neighbors.get(id) ?? []) {
          const p = prevPos.get(nb)
          if (p) return p
        }
        const v = view.current
        return { x: (width / 2 - v.tx) / v.k, y: (height / 2 - v.ty) / v.k }
      }
    )
    const isFirst = first.current
    first.current = false
    if (reducedMotion() || (isFirst && !bloom)) {
      sim.settle()
      draw()
      relabelSoon()
      return
    }
    if (isFirst) {
      const v = view.current
      sim.implode((width / 2 - v.tx) / v.k, (height / 2 - v.ty) / v.k)
    }
    sim.energy = 1
    wake()
  }, [nodes, edges, neighbors, width, height, bloom, draw, wake, relabelSoon])

  useEffect(() => {
    const sim = simRef.current
    sim.forces = forces
    sim.energy = Math.max(sim.energy, 0.5)
    wake()
  }, [forces, wake])

  // palette: on mount, on theme flips and once fonts are in
  useEffect(() => {
    const el = stageRef.current
    if (!el) return
    const refresh = () => {
      palette.current = readPalette(el)
      draw()
    }
    refresh()
    const mo = new MutationObserver(refresh)
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'style', 'class'] })
    document.fonts?.ready.then(refresh).catch(() => {})
    return () => mo.disconnect()
  }, [draw])

  // canvas backing store follows the CSS size
  useEffect(() => {
    const c = canvasRef.current
    if (!c) return
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    c.width = Math.round(width * dpr)
    c.height = Math.round(height * dpr)
    draw()
  }, [width, height, draw])

  useEffect(() => {
    wake()
  }, [hover, selected, highlight, labels, arrows, tagLabels, wake])

  // ─── view controls ───────────────────────────────────────────────────────

  const zoomAt = useCallback(
    (factor: number, cx: number, cy: number, animate: boolean) => {
      const base = viewTarget.current ?? view.current
      const k = Math.min(K_MAX, Math.max(K_MIN, base.k * factor))
      const wx = (cx - base.tx) / base.k
      const wy = (cy - base.ty) / base.k
      const next = { k, tx: cx - wx * k, ty: cy - wy * k }
      if (animate && !reducedMotion()) viewTarget.current = next
      else {
        viewTarget.current = null
        Object.assign(view.current, next)
      }
      simRef.current.fieldRadius = 120 / k
      wake()
      draw()
      relabelSoon()
    },
    [wake, draw, relabelSoon]
  )

  useImperativeHandle(
    ref,
    () => ({
      zoomBy: (factor) => zoomAt(factor, width / 2, height / 2, true),
      reset: () => {
        const next = { k: 1, tx: 0, ty: 0 }
        if (reducedMotion()) Object.assign(view.current, next)
        else viewTarget.current = next
        simRef.current.fieldRadius = 120
        wake()
        draw()
      },
      replay: () => {
        if (reducedMotion()) return
        const v = view.current
        simRef.current.implode((width / 2 - v.tx) / v.k, (height / 2 - v.ty) / v.k, 0.04)
        simRef.current.energy = 1
        wake()
      },
    }),
    [zoomAt, width, height, wake, draw]
  )

  // wheel / trackpad pinch: zoom about the pointer (needs a non-passive listener)
  useEffect(() => {
    const c = canvasRef.current
    if (!c || !panZoom) return
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      const rect = c.getBoundingClientRect()
      const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY
      zoomAt(Math.exp(-dy * (e.ctrlKey ? 0.01 : 0.0022)), e.clientX - rect.left, e.clientY - rect.top, false)
    }
    c.addEventListener('wheel', onWheel, { passive: false })
    return () => c.removeEventListener('wheel', onWheel)
  }, [panZoom, zoomAt])

  // ─── pointer: hover, drag, pan, pinch, tap ───────────────────────────────

  const pointers = useRef(new Map<number, { x: number; y: number }>())
  const gesture = useRef<
    | { kind: 'none' }
    | {
        kind: 'press'
        id: number
        x0: number
        y0: number
        node: string | null
        moved: boolean
        type: string
        ox: number
        oy: number
        tx0: number
        ty0: number
        /** Touch on the full graph: a node only moves after a 300ms hold (else the finger pans). */
        held: boolean
        hold: number
      }
    | { kind: 'pinch'; d0: number; mx: number; my: number; k0: number; tx0: number; ty0: number }
  >({ kind: 'none' })

  const local = (e: { clientX: number; clientY: number }) => {
    const rect = canvasRef.current!.getBoundingClientRect()
    return { x: e.clientX - rect.left, y: e.clientY - rect.top }
  }
  const toWorld = (p: { x: number; y: number }) => {
    const v = view.current
    return { x: (p.x - v.tx) / v.k, y: (p.y - v.ty) / v.k }
  }
  const hitTest = (p: { x: number; y: number }, coarse: boolean): string | null => {
    const v = view.current
    const rk = Math.sqrt(Math.min(Math.max(v.k, 0.6), 2.4)) * live.current.nodeScale
    let best: string | null = null
    let bestD = Infinity
    for (const n of simRef.current.nodes) {
      if (n.leaving) continue
      const d = Math.hypot(n.x * v.k + v.tx - p.x, n.y * v.k + v.ty - p.y)
      const reach = Math.max(n.r * rk + 6, coarse ? 22 : 12)
      if (d <= reach && d < bestD) {
        best = n.id
        bestD = d
      }
    }
    return best
  }

  const setHoverId = (id: string | null) => {
    if (hoverRef.current === id) return
    hoverRef.current = id
    simRef.current.hoverId = id
    setHover(id)
    onHighlight?.(id)
  }

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const p = local(e)
    pointers.current.set(e.pointerId, p)
    e.currentTarget.setPointerCapture?.(e.pointerId)
    if (pointers.current.size === 2 && panZoom) {
      const [a, b] = [...pointers.current.values()]
      const v = view.current
      viewTarget.current = null
      simRef.current.dragId = null
      gesture.current = { kind: 'pinch', d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, k0: v.k, tx0: v.tx, ty0: v.ty }
      return
    }
    if (pointers.current.size > 1) return
    const coarse = e.pointerType !== 'mouse'
    const node = hitTest(p, coarse)
    const w = toWorld(p)
    const sn = node ? simRef.current.byId.get(node) : undefined
    const needsHold = coarse && panZoom && !!node
    const hold = needsHold
      ? window.setTimeout(() => {
          const g = gesture.current
          if (g.kind !== 'press' || g.id !== e.pointerId || g.moved) return
          g.held = true
          setHoverId(g.node)
        }, 300)
      : 0
    gesture.current = {
      kind: 'press',
      id: e.pointerId,
      x0: p.x,
      y0: p.y,
      node,
      moved: false,
      type: e.pointerType,
      ox: sn ? sn.x - w.x : 0,
      oy: sn ? sn.y - w.y : 0,
      tx0: view.current.tx,
      ty0: view.current.ty,
      held: !needsHold,
      hold,
    }
  }

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const p = local(e)
    const sim = simRef.current
    if (pointers.current.has(e.pointerId)) pointers.current.set(e.pointerId, p)
    const g = gesture.current

    if (g.kind === 'pinch') {
      const pts = [...pointers.current.values()]
      if (pts.length < 2) return
      const [a, b] = pts
      const d = Math.hypot(a.x - b.x, a.y - b.y)
      const mx = (a.x + b.x) / 2
      const my = (a.y + b.y) / 2
      const k = Math.min(K_MAX, Math.max(K_MIN, (g.k0 * d) / g.d0))
      const wx = (g.mx - g.tx0) / g.k0
      const wy = (g.my - g.ty0) / g.k0
      Object.assign(view.current, { k, tx: mx - wx * k, ty: my - wy * k })
      sim.fieldRadius = 120 / k
      draw()
      return
    }

    if (g.kind === 'press' && g.id === e.pointerId) {
      if (!g.moved && Math.hypot(p.x - g.x0, p.y - g.y0) > 4) {
        // on a non-pan local graph, touch drags belong to the page scroll
        if (!panZoom && g.type !== 'mouse') return
        // a quick swipe that starts on a node pans the graph; only a held node moves
        if (g.node && !g.held) {
          window.clearTimeout(g.hold)
          g.node = null
        }
        g.moved = true
        if (g.node) {
          sim.dragId = g.node
          setHoverId(g.node)
          canvasRef.current?.classList.add('is-dragging')
        } else if (panZoom) {
          viewTarget.current = null
          canvasRef.current?.classList.add('is-panning')
        }
      }
      if (!g.moved) return
      if (g.node) {
        const n = sim.byId.get(g.node)
        if (n) {
          const w = toWorld(p)
          n.x = w.x + g.ox
          n.y = w.y + g.oy
          sim.energy = 1
          if (reducedMotion()) draw()
          else wake()
        }
      } else if (panZoom) {
        view.current.tx = g.tx0 + (p.x - g.x0)
        view.current.ty = g.ty0 + (p.y - g.y0)
        draw()
      }
      return
    }

    if (e.pointerType === 'mouse') {
      const id = hitTest(p, false)
      setHoverId(id)
      if (canvasRef.current) canvasRef.current.style.cursor = id ? 'pointer' : panZoom ? 'grab' : 'default'
      if (!reducedMotion()) {
        sim.pointer = toWorld(p)
        sim.energy = Math.max(sim.energy, 0.2)
        wake()
      }
    }
  }

  const endPointer = (e: React.PointerEvent<HTMLCanvasElement>, cancelled: boolean) => {
    pointers.current.delete(e.pointerId)
    const g = gesture.current
    const sim = simRef.current
    canvasRef.current?.classList.remove('is-dragging', 'is-panning')
    if (g.kind === 'pinch') {
      if (pointers.current.size === 0) gesture.current = { kind: 'none' }
      return
    }
    if (g.kind !== 'press' || g.id !== e.pointerId) return
    window.clearTimeout(g.hold)
    gesture.current = { kind: 'none' }
    if (g.moved && !g.node && panZoom) relabelSoon()
    if (g.moved && g.node) {
      // a mouse leaves the node where it was dropped; a finger lets it spring home
      const n = sim.byId.get(g.node)
      if (n && g.type === 'mouse') sim.pin(n.id, n.x, n.y)
      sim.dragId = null
      sim.energy = 1
      wake()
      if (g.type !== 'mouse') setHoverId(null)
      return
    }
    if (g.type !== 'mouse' && hoverRef.current) setHoverId(null) // a hold that never moved
    if (cancelled || g.moved) return
    const node = g.node
    const placed = node ? placedRef.current.get(node) : undefined
    if (!placed) {
      if (selectedRef.current) setSelected(null)
      return
    }
    if (g.type === 'mouse') {
      if (node !== live.current.centerId) onOpen(placed)
      return
    }
    // touch / pen: first tap selects, a second tap on the same node opens
    if (selectedRef.current === node && node !== live.current.centerId) onOpen(placed)
    else setSelected(node)
  }

  const onPointerLeave = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType !== 'mouse' || gesture.current.kind !== 'none') return
    setHoverId(null)
    simRef.current.pointer = null
    simRef.current.energy = Math.max(simRef.current.energy, 0.2)
    wake()
  }

  // a selection that left the data (filter change) clears itself
  useEffect(() => {
    if (selected && !placedById.has(selected)) setSelected(null)
    if (hover && !placedById.has(hover)) setHoverId(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placedById])

  const hovered = hover ? placedById.get(hover) : undefined
  const picked = selected ? placedById.get(selected) : undefined
  const info = hovered ? describe(hovered) : null
  const pickedInfo = picked ? describe(picked) : null

  return (
    <div
      ref={stageRef}
      className={`gc-stage${panZoom ? ' gc-stage--pan' : ''}${className ? ` ${className}` : ''}`}
      style={{ width, height }}
    >
      <canvas
        ref={canvasRef}
        className="gc-canvas"
        style={{ width, height }}
        role="img"
        aria-label={ariaLabel}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={(e) => endPointer(e, false)}
        onPointerCancel={(e) => endPointer(e, true)}
        onPointerLeave={onPointerLeave}
        onContextMenu={(e) => gesture.current.kind !== 'none' && e.preventDefault()}
      />
      {hovered && info && (
        <div className="gc-tip" ref={tipRef} aria-hidden="true">
          <span className="gc-tip-title">{info.title}</span>
          <span className="gc-tip-meta">
            {[info.meta, plural(hovered.degree, 'link')].filter(Boolean).join(' · ')}
          </span>
        </div>
      )}
      {children}
      {picked && pickedInfo && (
        <div className={`gc-card gc-card--${cardPlacement} g-tone-${picked.tone}`} role="group" aria-label="Selected node">
          <span className="gc-card-dot" aria-hidden="true" />
          <span className="gc-card-text">
            <span className={`gc-card-title${pickedInfo.name ? ' gc-card-title--name' : ''}`}>{pickedInfo.name ?? pickedInfo.title}</span>
            <span className="gc-card-meta">
              {[plural(picked.degree, 'link'), pickedInfo.meta].filter(Boolean).join(' · ')}
            </span>
          </span>
          {picked.id !== centerId && (
            <button type="button" className="gc-card-open" onClick={() => onOpen(picked)}>
              Open
            </button>
          )}
          <button type="button" className="gc-card-close" aria-label="Clear selection" onClick={() => setSelected(null)}>
            <Icon name="close" size={16} />
          </button>
        </div>
      )}
      <span className="visually-hidden" aria-live="polite">
        {picked && pickedInfo ? `${pickedInfo.title} selected. Tap again or press Open to open it.` : ''}
      </span>
    </div>
  )
})

export default GraphCanvas

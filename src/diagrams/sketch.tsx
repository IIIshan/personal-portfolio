/**
 * Sketch primitives for the blog diagrams.
 *
 * Shapes are generated with rough.js' *generator* (no DOM access) using a seed
 * derived from the diagram id + shape key, so a shape never jitters between
 * renders, layouts or reloads. The op-sets are emitted as plain React <path>s
 * and coloured entirely through CSS custom properties (see diagrams.css), so
 * dark and light themes come for free.
 */
import { createContext, useContext, useMemo } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import rough from 'roughjs'
import type { Drawable, Options } from 'roughjs/bin/core'

const gen = rough.generator()

/** Colour roles. ink/soft/faint are foreground greys; c/p/a/b are the section neons. */
export type Tone = 'ink' | 'soft' | 'faint' | 'c' | 'p' | 'a' | 'b'
export type FillStyle = 'hachure' | 'solid' | 'cross-hatch' | 'zigzag' | 'dots'
type Pt = [number, number]

/** The diagram id seeds every shape inside it. */
export const SeedContext = createContext('dg')
/** True in the stacked phone layout: mono labels never go below 15 units there (~12.9px at 360px);
 *  in the wide layout mono never goes below 14.4 units (12px at the 600px switch). */
export const NarrowContext = createContext(false)
/** The viewBox meta.ts promised for this layout (checked in development). */
export const ExpectedSizeContext = createContext<[number, number] | null>(null)

function hash(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return (h >>> 0) % 2147483646 + 1
}

interface Common {
  /** Stable key — together with the diagram id it fixes the random seed. */
  k: string
  tone?: Tone
  fill?: Tone
  fillStyle?: FillStyle
  dashed?: boolean
  /** Stroke width in viewBox units. */
  sw?: number
  /** Draw-on order (stagger step). */
  o?: number
  /** rough.js roughness (default 1). */
  r?: number
  className?: string
}

interface Set {
  type: 'path' | 'fillPath' | 'fillSketch'
  d: string
}

function useSets(c: Common, make: (opts: Options) => Drawable, geo: unknown): Set[] {
  const id = useContext(SeedContext)
  const key = JSON.stringify(geo)
  return useMemo(() => {
    const opts: Options = {
      seed: hash(`${id}:${c.k}`),
      roughness: c.r ?? 1,
      bowing: 1,
      strokeWidth: c.sw ?? 1.6,
      stroke: 'S',
      preserveVertices: true,
    }
    if (c.fill) {
      opts.fill = 'F'
      opts.fillStyle = c.fillStyle ?? 'hachure'
      opts.hachureGap = 6
      opts.hachureAngle = -41
      opts.fillWeight = 1.1
    }
    if (c.dashed) opts.disableMultiStroke = true
    const drawable = make(opts)
    return drawable.sets.map((s) => ({ type: s.type, d: gen.opsToPath(s, 1) }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, c.k, c.r, c.sw, c.fill, c.fillStyle, c.dashed, key])
}

function Paths({ sets, c }: { sets: Set[]; c: Common }) {
  const cls = ['sk', `sk--${c.tone ?? 'ink'}`, c.fill && `skf--${c.fill}`, c.dashed && 'sk--dashed', c.className]
    .filter(Boolean)
    .join(' ')
  const anim = !c.dashed
  return (
    <g className={cls} style={{ '--o': c.o ?? 0, '--sw': c.sw ?? 1.6 } as CSSProperties}>
      {sets.map((s, i) =>
        s.type === 'fillPath' ? (
          <path key={i} className="sk-f" d={s.d} />
        ) : (
          <path
            key={i}
            className={s.type === 'fillSketch' ? 'sk-h' : 'sk-s'}
            d={s.d}
            pathLength={anim ? 1 : undefined}
          />
        )
      )}
    </g>
  )
}

export function Box(p: Common & { x: number; y: number; w: number; h: number }) {
  const sets = useSets(p, (o) => gen.rectangle(p.x, p.y, p.w, p.h, o), [p.x, p.y, p.w, p.h])
  return <Paths sets={sets} c={p} />
}

export function Ellipse(p: Common & { cx: number; cy: number; w: number; h: number }) {
  const sets = useSets(p, (o) => gen.ellipse(p.cx, p.cy, p.w, p.h, o), [p.cx, p.cy, p.w, p.h])
  return <Paths sets={sets} c={p} />
}

export function Poly(p: Common & { pts: Pt[] }) {
  const sets = useSets(p, (o) => gen.polygon(p.pts, o), p.pts)
  return <Paths sets={sets} c={p} />
}

export function Line(p: Common & { pts: Pt[]; curve?: boolean }) {
  const sets = useSets(
    p,
    (o) => (p.curve ? gen.curve(p.pts, o) : gen.linearPath(p.pts, o)),
    [p.pts, p.curve]
  )
  return <Paths sets={sets} c={p} />
}

function headPts(from: Pt, tip: Pt, size: number): Pt[] {
  const a = Math.atan2(tip[1] - from[1], tip[0] - from[0])
  const s = 0.45
  return [
    [tip[0] - size * Math.cos(a - s), tip[1] - size * Math.sin(a - s)],
    tip,
    [tip[0] - size * Math.cos(a + s), tip[1] - size * Math.sin(a + s)],
  ]
}

/** A sketched arrow along a polyline (or a smooth curve through the points). */
export function Arrow(p: Common & { pts: Pt[]; curve?: boolean; head?: 'end' | 'start' | 'both' | 'none'; hs?: number }) {
  const head = p.head ?? 'end'
  const hs = p.hs ?? 11
  const n = p.pts.length
  return (
    <g>
      <Line {...p} />
      {(head === 'end' || head === 'both') && (
        <Line k={`${p.k}>`} pts={headPts(p.pts[n - 2], p.pts[n - 1], hs)} tone={p.tone} sw={p.sw} o={p.o} r={0.6} />
      )}
      {(head === 'start' || head === 'both') && (
        <Line k={`${p.k}<`} pts={headPts(p.pts[1], p.pts[0], hs)} tone={p.tone} sw={p.sw} o={p.o} r={0.6} />
      )}
    </g>
  )
}

/** Hand-lettered (or mono) label. `children` may be a string or an array of lines. */
export function T({
  x,
  y,
  children,
  size,
  tone = 'ink',
  a = 'middle',
  mono = false,
  bold = false,
  o = 0,
  lh = 1.18,
}: {
  x: number
  y: number
  children: string | string[]
  size?: number
  tone?: Tone
  a?: 'start' | 'middle' | 'end'
  mono?: boolean
  bold?: boolean
  o?: number
  lh?: number
}) {
  const narrow = useContext(NarrowContext)
  const lines = Array.isArray(children) ? children : [children]
  const base = size ?? (mono ? 14 : 21)
  const fs = narrow ? Math.max(base, mono ? 15 : 17) : mono ? Math.max(base, 14.4) : base
  const step = fs * lh
  const y0 = y - ((lines.length - 1) * step) / 2
  return (
    <text
      className={`sk-t sk-t--${tone}${mono ? ' sk-t--mono' : ' sk-t--hand'}${bold ? ' sk-t--bold' : ''}`}
      x={x}
      y={y0}
      fontSize={fs}
      textAnchor={a}
      dominantBaseline="central"
      style={{ '--o': o } as CSSProperties}
    >
      {lines.map((l, i) => (
        <tspan key={i} x={x} dy={i === 0 ? 0 : step}>
          {l}
        </tspan>
      ))}
    </text>
  )
}

/** A small "packet" that travels once along a route when the figure draws in. */
export function Packet({ pts, tone = 'p', delay = 0, dur = 2.4 }: { pts: Pt[]; tone?: Tone; delay?: number; dur?: number }) {
  const d = 'M' + pts.map((p) => p.join(' ')).join(' L')
  return (
    <path
      className={`sk-packet sk-packet--${tone}`}
      d={d}
      pathLength={1}
      style={{ '--pd': `${delay}s`, '--pdur': `${dur}s` } as CSSProperties}
    />
  )
}

/** The SVG canvas. Width is always 100% of the figure; the viewBox picks the layout. */
export function Svg({ w, h, children }: { w: number; h: number; children: ReactNode }) {
  const expected = useContext(ExpectedSizeContext)
  if (import.meta.env.DEV && expected && (expected[0] !== w || expected[1] !== h))
    console.warn(`diagram viewBox ${w}x${h} does not match meta.ts ${expected.join('x')}: the reserved height will jump`)
  return (
    <svg className="dg-svg" viewBox={`0 0 ${w} ${h}`} width="100%" aria-hidden="true" focusable="false">
      {children}
    </svg>
  )
}

export type DiagramProps = { narrow: boolean }

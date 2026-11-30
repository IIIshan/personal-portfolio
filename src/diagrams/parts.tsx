/** Small composites built from the sketch primitives (boxes with labels, marks, icons). */
import { Box, Ellipse, Line, T } from './sketch'
import type { FillStyle, Tone } from './sketch'

/** A labelled box: optional hand-lettered title line + mono / hand body lines, centred. */
export function Node({
  k,
  x,
  y,
  w,
  h,
  title,
  mono,
  hand,
  tone = 'ink',
  fill,
  fillStyle,
  textTone,
  monoTone,
  dashed,
  o = 0,
  size,
  msize,
}: {
  k: string
  x: number
  y: number
  w: number
  h: number
  title?: string
  mono?: string | string[]
  hand?: string | string[]
  tone?: Tone
  fill?: Tone
  fillStyle?: FillStyle
  textTone?: Tone
  monoTone?: Tone
  dashed?: boolean
  o?: number
  size?: number
  msize?: number
}) {
  const parts: { kind: 'title' | 'mono' | 'hand'; text: string }[] = []
  if (title) parts.push({ kind: 'title', text: title })
  for (const m of mono === undefined ? [] : Array.isArray(mono) ? mono : [mono]) parts.push({ kind: 'mono', text: m })
  for (const m of hand === undefined ? [] : Array.isArray(hand) ? hand : [hand]) parts.push({ kind: 'hand', text: m })
  const hs = size ?? 20
  const ms = msize ?? 14
  const lh = (p: (typeof parts)[number]) => (p.kind === 'mono' ? ms * 1.45 : hs * 1.12)
  const total = parts.reduce((n, p) => n + lh(p), 0)
  let cy = y + h / 2 - total / 2
  return (
    <g>
      <Box k={k} x={x} y={y} w={w} h={h} tone={tone} fill={fill} fillStyle={fillStyle} dashed={dashed} o={o} />
      {parts.map((p, i) => {
        const yy = cy + lh(p) / 2
        cy += lh(p)
        return (
          <T
            key={i}
            x={x + w / 2}
            y={yy}
            mono={p.kind === 'mono'}
            bold={p.kind === 'title'}
            size={p.kind === 'mono' ? ms : hs}
            tone={p.kind === 'mono' ? monoTone ?? textTone ?? 'ink' : p.kind === 'hand' ? textTone ?? 'soft' : textTone ?? 'ink'}
            o={o}
          >
            {p.text}
          </T>
        )
      })}
    </g>
  )
}

/** A hand-drawn tick. */
export function Check({ k, x, y, s = 14, tone = 'p', o = 0 }: { k: string; x: number; y: number; s?: number; tone?: Tone; o?: number }) {
  return (
    <Line
      k={k}
      pts={[
        [x - s * 0.5, y],
        [x - s * 0.12, y + s * 0.4],
        [x + s * 0.55, y - s * 0.45],
      ]}
      tone={tone}
      sw={2.4}
      o={o}
      r={0.5}
    />
  )
}

/** A hand-drawn cross. */
export function Cross({ k, x, y, s = 12, tone = 'b', o = 0 }: { k: string; x: number; y: number; s?: number; tone?: Tone; o?: number }) {
  return (
    <g>
      <Line k={`${k}a`} pts={[[x - s / 2, y - s / 2], [x + s / 2, y + s / 2]]} tone={tone} sw={2.4} o={o} r={0.5} />
      <Line k={`${k}b`} pts={[[x + s / 2, y - s / 2], [x - s / 2, y + s / 2]]} tone={tone} sw={2.4} o={o} r={0.5} />
    </g>
  )
}

/** A filled dot (status marker). */
export function Dot({ k, x, y, d = 13, tone = 'b', o = 0 }: { k: string; x: number; y: number; d?: number; tone?: Tone; o?: number }) {
  return <Ellipse k={k} cx={x} cy={y} w={d} h={d} tone={tone} fill={tone} fillStyle="solid" sw={1.6} o={o} r={0.6} />
}

/** Three overlapping "data block" squares. */
export function DataStack({ k, x, y, s = 26, tone = 'ink', fill = 'c', o = 0 }: { k: string; x: number; y: number; s?: number; tone?: Tone; fill?: Tone; o?: number }) {
  return (
    <g>
      {[2, 1, 0].map((i) => (
        <Box key={i} k={`${k}${i}`} x={x + i * 6} y={y - i * 6} w={s} h={s} tone={tone} fill={fill} fillStyle={i === 0 ? 'hachure' : 'solid'} o={o} r={0.7} />
      ))}
    </g>
  )
}

/** A block full of pointers (horizontal slot lines). */
export function PtrBlock({ k, x, y, w = 48, h = 44, stack = 1, tone = 'c', o = 0 }: { k: string; x: number; y: number; w?: number; h?: number; stack?: number; tone?: Tone; o?: number }) {
  return (
    <g>
      {Array.from({ length: stack }, (_, i) => stack - 1 - i).map((i) => (
        <g key={i}>
          <Box k={`${k}${i}`} x={x + i * 5} y={y - i * 5} w={w} h={h} tone={tone} fill={i === 0 ? undefined : tone} fillStyle="solid" o={o} r={0.7} />
        </g>
      ))}
      {[0.28, 0.5, 0.72].map((f, j) => (
        <Line key={j} k={`${k}l${j}`} pts={[[x + 8, y + h * f], [x + w - 8, y + h * f]]} tone="soft" sw={1.2} o={o} r={0.6} />
      ))}
    </g>
  )
}

import { Arrow, Box, Svg, T } from '../sketch'
import type { DiagramProps } from '../sketch'
import { DataStack, PtrBlock } from '../parts'

/**
 * §4 — classic Unix pointer tree: 12 direct, then single / double / triple indirect.
 * 4 KB blocks, 4-byte pointers → 1024 pointers per block (all numbers from the post).
 */

const ROWS = [
  { label: '12 direct', slot: '1–12', depth: 0, reach: '12 × 4 KB = 48 KB', tone: 'p' as const },
  { label: 'single indirect', slot: '13th', depth: 1, reach: '1024 × 4 KB = 4 MB', tone: 'c' as const },
  { label: 'double indirect', slot: '14th', depth: 2, reach: '1024² × 4 KB = 4 GB', tone: 'c' as const },
  { label: 'triple indirect', slot: '15th', depth: 3, reach: '1024³ × 4 KB = 4 TB', tone: 'c' as const },
]

function Chain({ k, x0, y, depth, step, dataX, pw, ph, o }: { k: string; x0: number; y: number; depth: number; step: number; dataX: number; pw: number; ph: number; o: number }) {
  const els = []
  let x = x0
  for (let d = 0; d < depth; d++) {
    const bx = x0 + 34 + d * step
    els.push(<Arrow key={`a${d}`} k={`${k}a${d}`} pts={[[x + 2, y], [bx - 6, y]]} tone="soft" hs={9} o={o + d * 0.5} />)
    els.push(<PtrBlock key={`p${d}`} k={`${k}p${d}`} x={bx} y={y - ph / 2} w={pw} h={ph} stack={d === 0 ? 1 : 2} o={o + d * 0.5} />)
    x = bx + pw + (d === 0 ? 0 : 5)
  }
  els.push(<Arrow key="ad" k={`${k}ad`} pts={[[x + 2, y], [dataX - 6, y]]} tone="soft" hs={9} o={o + depth * 0.5} />)
  els.push(<DataStack key="ds" k={`${k}ds`} x={dataX} y={y - 11} s={24} fill={depth === 0 ? 'p' : 'c'} o={o + depth * 0.5} />)
  return <g>{els}</g>
}

export default function Pointers({ narrow }: DiagramProps) {
  if (narrow) {
    const cw = 21.4
    return (
      <Svg w={360} h={624}>
        <T x={20} y={16} a="start" bold o={0}>
          the inode’s 15 block pointers
        </T>
        {Array.from({ length: 15 }, (_, i) => (
          <Box key={i} k={`s${i}`} x={20 + i * cw} y={36} w={cw - 3} h={30} tone={i < 12 ? 'p' : 'c'} fill={i < 12 ? 'p' : 'c'} fillStyle="solid" sw={1.3} r={0.6} o={0} />
        ))}
        <T x={20 + 6 * cw} y={84} mono size={13} tone="p" o={0}>
          1–12 direct
        </T>
        <T x={20 + 13.5 * cw} y={84} mono size={13} tone="c" o={0}>
          13 14 15
        </T>
        {ROWS.map((r, i) => {
          const y0 = 122 + i * 124
          return (
            <g key={r.slot}>
              <T x={20} y={y0} a="start" bold tone={r.tone} o={1 + i}>
                {r.depth === 0 ? 'pointers 1–12: direct' : `${r.slot} pointer: ${r.label}`}
              </T>
              <Chain k={`r${i}`} x0={14} y={y0 + 42} depth={r.depth} step={64} dataX={280} pw={42} ph={36} o={1 + i} />
              <T x={20} y={y0 + 84} a="start" mono tone={r.tone} o={2 + i}>
                {r.reach}
              </T>
            </g>
          )
        })}
        <T x={180} y={612} size={18} tone="soft" o={6}>
          each pointer block holds 1024 pointers
        </T>
      </Svg>
    )
  }
  const rowY = [112, 202, 282, 362]
  const dataX = 498
  return (
    <Svg w={720} h={424}>
      <T x={330} y={20} size={18} tone="soft" o={0}>
        pointer blocks — 1024 pointers each
      </T>
      <T x={510} y={20} size={18} tone="soft" o={0}>
        data
      </T>
      <T x={620} y={20} size={18} tone="soft" o={0}>
        adds
      </T>
      <Box k="ino" x={10} y={34} w={140} h={386} tone="ink" sw={2.2} o={0} />
      <T x={80} y={54} bold size={22} o={0}>
        inode
      </T>
      {Array.from({ length: 12 }, (_, i) => (
        <Box key={i} k={`dc${i}`} x={22 + (i % 4) * 29} y={72 + Math.floor(i / 4) * 24} w={25} h={20} tone="p" fill="p" fillStyle="solid" sw={1.2} r={0.6} o={1} />
      ))}
      <T x={80} y={154} mono size={13} tone="p" o={1}>
        1–12: direct
      </T>
      {ROWS.slice(1).map((r, i) => (
        <g key={r.slot}>
          <Box k={`slot${i}`} x={20} y={rowY[i + 1] - 18} w={120} h={36} tone="c" fill="c" fillStyle="solid" sw={1.6} o={2 + i} />
          <T x={80} y={rowY[i + 1] - 1} mono size={13} tone="c" o={2 + i}>
            {r.slot}
          </T>
          <T x={80} y={rowY[i + 1] + 32} size={17} tone="soft" o={2 + i}>
            {r.label}
          </T>
        </g>
      ))}
      {ROWS.map((r, i) => (
        <g key={r.slot}>
          <Chain k={`r${i}`} x0={i === 0 ? 140 : 146} y={rowY[i]} depth={r.depth} step={100} dataX={dataX} pw={50} ph={40} o={2 + i} />
          <T x={548} y={rowY[i]} a="start" mono size={13.5} tone={r.tone} bold={i === 0} o={3 + i}>
            {r.reach}
          </T>
        </g>
      ))}
      <T x={320} y={rowY[0] - 16} size={18} tone="p" o={3}>
        zero indirection: one read per block
      </T>
      <T x={628} y={rowY[0] + 34} size={17} tone="soft" o={4}>
        {['most files on a typical', 'system are under 48 KB']}
      </T>
    </Svg>
  )
}

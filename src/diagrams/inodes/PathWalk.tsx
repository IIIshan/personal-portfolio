import { Arrow, Ellipse, Packet, Svg, T } from '../sketch'
import type { DiagramProps } from '../sketch'
import { DataStack, Node } from '../parts'

/** §3 — resolving /home/user/document.txt with the post's inode numbers. */

type Pt = [number, number]

const INODES = [
  { path: '/', n: '2' },
  { path: '/home', n: '131073' },
  { path: '/home/user', n: '262145' },
  { path: 'document.txt', n: '393280' },
]
const DIRS = [
  { of: '/', entry: 'home → 131073' },
  { of: '/home', entry: 'user → 262145' },
  { of: '/home/user', entry: 'document.txt → 393280' },
]

function InodeBubble({ k, cx, cy, path, n, last, o, w = 124 }: { k: string; cx: number; cy: number; path: string; n: string; last: boolean; o: number; w?: number }) {
  return (
    <g>
      <Ellipse k={k} cx={cx} cy={cy} w={w} h={70} tone="c" fill={last ? 'c' : undefined} fillStyle="solid" sw={2} o={o} />
      <T x={cx} y={cy - 13} size={18} o={o}>
        {path}
      </T>
      <T x={cx} y={cy + 13} mono bold size={13.5} tone="c" o={o}>
        {`inode ${n}`}
      </T>
    </g>
  )
}

function DirBlock({ k, x, y, w, of, entry, o, h = 60 }: { k: string; x: number; y: number; w: number; of: string; entry: string | string[]; o: number; h?: number }) {
  return <Node k={k} x={x} y={y} w={w} h={h} hand={`data of ${of}`} mono={entry} msize={14} textTone="soft" size={17} fill="faint" fillStyle="solid" o={o} />
}

/** Wide layout: an entry too long for its 172-unit block breaks after the arrow. */
const fitEntry = (entry: string): string | string[] => {
  if (entry.length <= 17) return entry
  const [name, n] = entry.split(' → ')
  return [`${name} →`, n]
}

export default function PathWalk({ narrow }: DiagramProps) {
  if (narrow) {
    const ix = 82
    const bx = 150
    const bw = 206
    const rowY = (i: number) => 62 + i * 70
    const route: Pt[] = []
    const els = []
    for (let i = 0; i < 4; i++) {
      const iy = rowY(i * 2)
      route.push([ix, iy])
      els.push(<InodeBubble key={`i${i}`} k={`i${i}`} cx={ix} cy={iy} path={INODES[i].path} n={INODES[i].n} last={i === 3} o={i * 2} w={140} />)
      if (i < 3) {
        const by = rowY(i * 2 + 1)
        route.push([bx + bw / 2, by])
        els.push(<DirBlock key={`d${i}`} k={`d${i}`} x={bx} y={by - 30} w={bw} of={DIRS[i].of} entry={DIRS[i].entry} o={i * 2 + 1} />)
        els.push(<Arrow key={`a${i}`} k={`a${i}`} pts={[[ix + 58, iy + 24], [bx + 30, by - 32]]} tone="soft" o={i * 2 + 1} />)
        els.push(<Arrow key={`b${i}`} k={`b${i}`} pts={[[bx + 30, by + 32], [ix + 58, rowY(i * 2 + 2) - 26]]} tone="c" o={i * 2 + 2} />)
      }
    }
    const fy = rowY(7)
    route.push([bx + 60, fy])
    return (
      <Svg w={360} h={640}>
        <T x={180} y={12} mono tone="soft" o={0}>
          cat /home/user/document.txt
        </T>
        {els}
        <Arrow k="af" pts={[[ix + 58, rowY(6) + 24], [bx + 26, fy - 4]]} tone="p" o={7} />
        <DataStack k="ds" x={bx + 40} y={fy - 12} s={30} fill="p" o={8} />
        <T x={bx + 96} y={fy - 4} a="start" size={19} tone="p" o={8}>
          {['file content', '→ cat. done.']}
        </T>
        <T x={180} y={fy + 64} size={18} tone="soft" o={9}>
          {['every step: read an inode, then', 'the data blocks it points to']}
        </T>
        <Packet pts={route} tone="p" delay={2} dur={3.4} />
      </Svg>
    )
  }
  const topY = 92
  const botY = 236
  const ixs = [74, 250, 426, 602]
  const bxs = [162, 338, 514]
  const bw = 172
  const route: Pt[] = []
  ixs.forEach((x, i) => {
    route.push([x, topY])
    if (i < 3) route.push([bxs[i], botY])
  })
  route.push([660, botY + 4])
  return (
    <Svg w={720} h={330}>
      <T x={360} y={16} mono tone="soft" o={0}>
        cat /home/user/document.txt
      </T>
      {INODES.map((ino, i) => (
        <InodeBubble key={i} k={`i${i}`} cx={ixs[i]} cy={topY} path={ino.path} n={ino.n} last={i === 3} o={i * 2} w={i === 0 ? 104 : 130} />
      ))}
      {DIRS.map((d, i) => (
        <g key={i}>
          <Arrow k={`a${i}`} pts={[[ixs[i] + 18, topY + 38], [bxs[i] - 22, botY - 38]]} tone="soft" o={i * 2 + 1} />
          <DirBlock k={`d${i}`} x={bxs[i] - bw / 2} y={botY - 34} h={68} w={bw} of={d.of} entry={fitEntry(d.entry)} o={i * 2 + 1} />
          <Arrow k={`b${i}`} pts={[[bxs[i] + 22, botY - 38], [ixs[i + 1] - 18, topY + 38]]} tone="c" o={i * 2 + 2} />
        </g>
      ))}
      <Arrow k="af" pts={[[ixs[3] + 18, topY + 38], [640, botY - 30]]} tone="p" o={7} />
      <DataStack k="ds" x={628} y={botY - 8} s={30} fill="p" o={8} />
      <T x={662} y={botY + 48} size={19} tone="p" o={8}>
        {['file content', '→ cat. done.']}
      </T>
      <T x={250} y={44} size={17} tone="soft" o={2}>
        check permissions
      </T>
      <T x={426} y={44} size={17} tone="soft" o={4}>
        check permissions
      </T>
      <T x={320} y={312} size={18} tone="soft" o={9}>
        each hop: read an inode, follow its pointers, find the next name in its data
      </T>
      <Packet pts={route} tone="p" delay={2} dur={3.6} />
    </Svg>
  )
}

import { Box, Line, Svg, T } from '../sketch'
import type { DiagramProps } from '../sketch'

/** §2 — ext4's four areas (not to scale); the inode count is fixed at mkfs. */

const NOTES = {
  boot: ['the bootloader', '(only relevant on', 'the boot partition)'],
  sb: ['master record: fs type,', 'inode + block totals,', 'free counts, block size,', 'state'],
  it: ['array of all inodes —', 'inode number = index'],
  db: ['file content,', 'typically 4 KB blocks'],
}

function InodeCells({ x, y, w, h, cols, rows }: { x: number; y: number; w: number; h: number; cols: number; rows: number }) {
  const cw = w / cols
  const ch = h / rows
  const cells = []
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const n = r * cols + c + 1
      cells.push(
        <g key={n}>
          <Box k={`ic${n}`} x={x + c * cw + 3} y={y + r * ch + 3} w={cw - 6} h={ch - 6} tone={n === 2 ? 'c' : 'soft'} fill={n === 2 ? 'c' : undefined} fillStyle="solid" sw={1.2} r={0.6} o={3} />
          {n <= 3 && (
            <T x={x + c * cw + cw / 2} y={y + r * ch + ch / 2} mono size={12.5} tone={n === 2 ? 'c' : 'faint'} o={3}>
              {String(n)}
            </T>
          )}
        </g>
      )
    }
  return <g>{cells}</g>
}

function DataCells({ x, y, w, h, cols, rows }: { x: number; y: number; w: number; h: number; cols: number; rows: number }) {
  const cw = w / cols
  const ch = h / rows
  const cells = []
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const n = r * cols + c
      cells.push(<Box key={n} k={`dc${n}`} x={x + c * cw + 3} y={y + r * ch + 3} w={cw - 6} h={ch - 6} tone="faint" sw={1.1} r={0.6} o={4} />)
    }
  return <g>{cells}</g>
}

export default function DiskLayout({ narrow }: DiagramProps) {
  if (narrow) {
    const x = 14
    const w = 120
    const parts = [
      { k: 'boot', y: 30, h: 96, label: 'boot block', note: NOTES.boot },
      { k: 'sb', y: 126, h: 112, label: 'superblock', note: NOTES.sb },
      { k: 'it', y: 238, h: 128, label: 'inode table', note: NOTES.it },
      { k: 'db', y: 366, h: 142, label: 'data blocks', note: NOTES.db },
    ]
    return (
      <Svg w={360} h={590}>
        <T x={x} y={12} a="start" size={18} tone="soft" o={0}>
          start of the disk ↓ (not to scale)
        </T>
        {parts.map((p, i) => (
          <g key={p.k}>
            <Box k={p.k} x={x} y={p.y} w={w} h={p.h} tone={p.k === 'it' ? 'c' : 'ink'} fill={p.k === 'sb' ? 'a' : p.k === 'boot' ? 'faint' : undefined} sw={2} o={i} />
            <T x={x + w + 16} y={p.y + 16} a="start" mono bold tone={p.k === 'it' ? 'c' : 'ink'} o={i}>
              {p.label}
            </T>
            <T x={x + w + 16} y={p.y + 40 + ((p.note.length - 1) * 21) / 2} a="start" size={18} tone="soft" o={i}>
              {p.note}
            </T>
          </g>
        ))}
        <InodeCells x={x + 8} y={246} w={w - 16} h={112} cols={3} rows={4} />
        <DataCells x={x + 8} y={374} w={w - 16} h={126} cols={3} rows={5} />
        <T x={x + w + 16} y={332} a="start" size={18} tone="b" bold o={6}>
          {['count fixed at mkfs', '(cell 2 = root /)']}
        </T>
        <T x={180} y={554} size={19} tone="b" o={7}>
          {['run out of inodes → no new files,', 'even with plenty of free space']}
        </T>
      </Svg>
    )
  }
  const y = 132
  const h = 80
  const seg = { boot: [8, 70], sb: [78, 116], it: [194, 196], db: [390, 322] } as const
  const note = (k: keyof typeof seg, label: string, tone: 'ink' | 'c', lines: readonly string[], nx: number, above: boolean, i: number) => {
    const [sx, sw] = seg[k]
    const cx = sx + sw / 2
    const n = lines.length
    const blockH = 24 + n * 21
    const top = above ? y - 22 - blockH : y + h + 22
    return (
      <g key={k}>
        <Line k={`lead${k}`} pts={above ? [[cx, y - 4], [nx, y - 20]] : [[cx, y + h + 4], [nx, y + h + 20]]} tone="faint" sw={1.2} o={4 + i} />
        <T x={nx} y={top + 10} mono bold size={13.5} tone={tone} o={4 + i}>
          {label}
        </T>
        <T x={nx} y={top + 34 + ((n - 1) * 21) / 2} size={18} tone="soft" o={4 + i} lh={1.12}>
          {[...lines]}
        </T>
      </g>
    )
  }
  return (
    <Svg w={720} h={372}>
      <Box k="boot" x={seg.boot[0]} y={y} w={seg.boot[1]} h={h} fill="faint" sw={2} o={0} />
      <Box k="sb" x={seg.sb[0]} y={y} w={seg.sb[1]} h={h} fill="a" sw={2} o={1} />
      <Box k="it" x={seg.it[0]} y={y} w={seg.it[1]} h={h} tone="c" sw={2.2} o={2} />
      <Box k="db" x={seg.db[0]} y={y} w={seg.db[1]} h={h} sw={2} o={3} />
      <InodeCells x={seg.it[0] + 6} y={y + 6} w={seg.it[1] - 12} h={h - 12} cols={7} rows={3} />
      <DataCells x={seg.db[0] + 6} y={y + 6} w={seg.db[1] - 12} h={h - 12} cols={12} rows={3} />
      {note('boot', 'boot block', 'ink', NOTES.boot, 74, true, 0)}
      {note('sb', 'superblock', 'ink', NOTES.sb, 262, true, 1)}
      {note('it', 'inode table', 'c', NOTES.it, 292, false, 2)}
      {note('db', 'data blocks', 'ink', NOTES.db, 551, false, 3)}
      <T x={8} y={y + h + 24} a="start" size={17} tone="faint" o={0}>
        {['start of disk →', '(not to scale)']}
      </T>
      <T x={292} y={y + h + 136} size={19} bold tone="b" o={8}>
        {['inode count fixed at mkfs', '(cell 2 = root /)']}
      </T>
      <T x={551} y={y + h + 136} size={19} tone="b" o={9}>
        {['run out of inodes → no new files,', 'even with plenty of free space']}
      </T>
      <T x={560} y={40} size={18} tone="faint" o={9}>
        {['a typical ext4 filesystem', 'divides the disk into four areas']}
      </T>
    </Svg>
  )
}

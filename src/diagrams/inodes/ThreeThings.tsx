import { Arrow, Box, Line, Svg, T } from '../sketch'
import type { DiagramProps } from '../sketch'

/**
 * §1 — filename (directory entry) → inode (metadata + pointers) → data blocks.
 * Numbers: /etc/passwd is inode 1835009 (ls -i in the post) and "blocks 48291 through 48293".
 */

const FIELDS = ['file type', 'permissions', 'owner UID / GID', 'size', 'atime · mtime · ctime', 'link count']
const BLOCKS = ['48291', '48292', '48293']

function DirEntry({ x, y, w }: { x: number; y: number; w: number }) {
  return (
    <g>
      <T x={x + w / 2} y={y + 12} bold size={22} o={0}>
        1 · the filename
      </T>
      <T x={x + w / 2} y={y + 38} size={18} tone="soft" o={0}>
        a directory entry in /etc
      </T>
      <Box k="dir" x={x} y={y + 56} w={w} h={92} o={1} />
      <T x={x + 14} y={y + 76} a="start" mono size={13} tone="faint" o={1}>
        name → inode
      </T>
      <Line k="dirl" pts={[[x + 8, y + 92], [x + w - 8, y + 92]]} tone="faint" sw={1.2} o={1} />
      <Box k="dirrow" x={x + 8} y={y + 102} w={w - 16} h={34} tone="c" fill="c" fillStyle="solid" o={2} />
      <T x={x + w / 2} y={y + 119} mono o={2}>
        passwd → 1835009
      </T>
    </g>
  )
}

function Inode({ x, y, w, h, step = 24 }: { x: number; y: number; w: number; h: number; step?: number }) {
  return (
    <g>
      <T x={x + w / 2} y={y + 12} bold size={22} tone="c" o={3}>
        2 · the inode
      </T>
      <T x={x + w / 2} y={y + 38} mono size={13} tone="c" o={3}>
        #1835009
      </T>
      <Box k="ino" x={x} y={y + 56} w={w} h={h} tone="c" sw={2.2} o={3} />
      {FIELDS.map((f, i) => (
        <T key={f} x={x + 16} y={y + 78 + i * step} a="start" size={19} o={4}>
          {f}
        </T>
      ))}
      <Box k="ptrs" x={x + 8} y={y + 56 + h - 44} w={w - 16} h={36} tone="c" fill="c" fillStyle="solid" o={5} />
      <T x={x + w / 2} y={y + 56 + h - 26} size={19} bold o={5}>
        pointers to data blocks
      </T>
    </g>
  )
}

function Data({ x, y, w, stacked }: { x: number; y: number; w: number; stacked: boolean }) {
  const bw = 66
  const gap = stacked ? 14 : 10
  const total = BLOCKS.length * bw + (BLOCKS.length - 1) * gap
  const x0 = x + (w - total) / 2
  return (
    <g>
      <T x={x + w / 2} y={y + 12} bold size={22} o={6}>
        3 · the file data
      </T>
      <T x={x + w / 2} y={y + 38} size={18} tone="soft" o={6}>
        the bytes, in data blocks
      </T>
      {BLOCKS.map((b, i) => (
        <g key={b}>
          <Box k={`blk${i}`} x={x0 + i * (bw + gap)} y={y + 66} w={bw} h={58} fill="p" o={7 + i * 0.5} />
          <T x={x0 + i * (bw + gap) + bw / 2} y={y + 95} mono size={13} o={7 + i * 0.5}>
            {b}
          </T>
        </g>
      ))}
    </g>
  )
}

export default function ThreeThings({ narrow }: DiagramProps) {
  if (narrow) {
    return (
      <Svg w={360} h={664}>
        <DirEntry x={40} y={0} w={280} />
        <Arrow k="a1" pts={[[180, 152], [180, 176]]} tone="c" sw={2} o={2} />
        <Inode x={40} y={180} w={280} h={200} step={22} />
        <T x={180} y={454} size={18} tone="b" o={5}>
          no filename, no content in here
        </T>
        <Arrow k="a2" pts={[[180, 468], [180, 498]]} tone="c" sw={2} o={6} />
        <Data x={20} y={504} w={320} stacked />
        <T x={180} y={650} size={17} tone="soft" o={8}>
          “blocks 48291–48293”: the post’s example
        </T>
      </Svg>
    )
  }
  const yTop = 4
  return (
    <Svg w={720} h={334}>
      <DirEntry x={6} y={yTop} w={204} />
      <Arrow k="a1" pts={[[214, yTop + 119], [262, yTop + 119]]} tone="c" sw={2} o={2} />
      <Inode x={268} y={yTop} w={206} h={214} />
      <T x={371} y={yTop + 294} size={18} tone="b" o={5}>
        no filename, no content in here
      </T>
      <Arrow k="a2" curve pts={[[468, yTop + 248], [504, yTop + 214], [524, yTop + 132]]} tone="c" sw={2} o={6} />
      <Data x={504} y={yTop} w={212} stacked={false} />
      <T x={610} y={yTop + 160} size={18} tone="soft" o={8}>
        {['“read blocks 48291', 'through 48293”', '(the post’s example)']}
      </T>
    </Svg>
  )
}

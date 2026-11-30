import { Arrow, Box, Svg, T } from '../sketch'
import type { DiagramProps } from '../sketch'
import { Cross, DataStack, Node } from '../parts'

/** §7 — hard links share an inode; a symlink has its own inode whose data is a path. */

function Hard({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <T x={x + 170} y={y + 14} bold size={23} o={0}>
        hard links
      </T>
      <Node k="hA" x={x + 6} y={y + 48} w={122} h={40} mono="name A" hand="" o={1} />
      <Node k="hB" x={x + 6} y={y + 112} w={122} h={40} mono="name B" o={1} />
      <T x={x + 67} y={y + 172} size={16} tone="faint" o={1}>
        two directory entries
      </T>
      <Arrow k="hA>" pts={[[x + 132, y + 68], [x + 196, y + 92]]} tone="c" o={2} />
      <Arrow k="hB>" pts={[[x + 132, y + 132], [x + 196, y + 110]]} tone="c" o={2} />
      <Node k="hI" x={x + 200} y={y + 70} w={140} h={62} title="one inode" mono="links: 2" tone="c" fill="c" fillStyle="solid" o={3} />
      <Arrow k="hD" pts={[[x + 270, y + 136], [x + 270, y + 168]]} tone="soft" o={4} />
      <DataStack k="hds" x={x + 254} y={y + 178} s={26} fill="p" o={4} />
      <T x={x + 170} y={y + 240} size={18} tone="soft" o={5}>
        {['delete one name → links: 1, the data stays;', 'freed only when the link count drops to 0']}
      </T>
    </g>
  )
}

function Sym({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <T x={x + 170} y={y + 14} bold size={23} o={0}>
        symbolic link
      </T>
      <Node k="sE" x={x + 6} y={y + 48} w={122} h={40} mono="symlink" o={1} />
      <Arrow k="sE>" pts={[[x + 132, y + 68], [x + 196, y + 68]]} tone="c" o={2} />
      <Node k="sI" x={x + 200} y={y + 42} w={140} h={52} title="its OWN inode" tone="c" fill="c" fillStyle="solid" o={2} />
      <Arrow k="sI>" pts={[[x + 270, y + 98], [x + 270, y + 120]]} tone="soft" o={3} />
      <Node k="sD" x={x + 200} y={y + 124} w={140} h={52} hand={['data block:', 'the target’s path']} textTone="ink" size={18} fill="p" fillStyle="solid" tone="p" o={3} />
      <Arrow k="sP" curve pts={[[x + 196, y + 160], [x + 150, y + 176], [x + 100, y + 196]]} tone="p" dashed o={4} />
      <Node k="tE" x={x + 6} y={y + 200} w={122} h={40} mono="target" tone="soft" o={5} />
      <Box k="tX" x={x + 2} y={y + 196} w={130} h={48} tone="b" dashed o={6} />
      <Cross k="tx" x={x + 128} y={y + 198} s={18} o={6} />
      <T x={x + 236} y={y + 222} size={18} tone="b" o={6}>
        {['target deleted →', 'dangling: points to nothing']}
      </T>
    </g>
  )
}

export default function Links({ narrow }: DiagramProps) {
  if (narrow) {
    return (
      <Svg w={360} h={572}>
        <Hard x={6} y={0} />
        <Sym x={6} y={300} />
      </Svg>
    )
  }
  return (
    <Svg w={720} h={284}>
      <Hard x={4} y={0} />
      <Box k="div" x={362} y={20} w={0.5} h={240} tone="faint" o={0} />
      <Sym x={374} y={0} />
    </Svg>
  )
}

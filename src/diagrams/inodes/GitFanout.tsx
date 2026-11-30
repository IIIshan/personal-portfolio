import { useContext } from 'react'
import type { CSSProperties } from 'react'
import { Arrow, Line, NarrowContext, Poly, Svg, T } from '../sketch'
import type { DiagramProps } from '../sketch'
import { Node } from '../parts'

/** §6.1 — Git's two-level object fan-out, with the post's example hash. */

const HASH = '8d4ae0101c238b939f1c7d6118d042c1613917d5'
const DIR = HASH.slice(0, 2) // "8d"
const FILE = HASH.slice(2) // 38 chars
const CW = 0.6 // mono advance, em

/** One mono line with the first `split` characters in the accent. */
function HashLine({ x, y, size, head, tail, o }: { x: number; y: number; size: number; head: string; tail: string; o: number }) {
  const narrow = useContext(NarrowContext)
  const fs = narrow ? Math.max(size, 15) : size
  return (
    <text className="sk-t sk-t--mono" x={x} y={y} fontSize={fs} dominantBaseline="central" style={{ '--o': o } as CSSProperties}>
      {head && (
        <tspan className="sk-t--c" fontWeight={700}>
          {head}
        </tspan>
      )}
      <tspan className="sk-t--soft">{tail}</tspan>
    </text>
  )
}

function Folder({ k, x, y, w, label, hot, o }: { k: string; x: number; y: number; w: number; label: string; hot: boolean; o: number }) {
  const h = 34
  return (
    <g>
      <Poly
        k={k}
        pts={[
          [x, y + 6],
          [x + w * 0.38, y + 6],
          [x + w * 0.46, y],
          [x + w, y],
          [x + w, y + h],
          [x, y + h],
        ]}
        tone={hot ? 'c' : 'soft'}
        fill={hot ? 'c' : undefined}
        fillStyle="solid"
        sw={hot ? 2.2 : 1.4}
        r={0.7}
        o={o}
      />
      <T x={x + w / 2} y={y + h / 2 + 3} mono bold={hot} size={13} tone={hot ? 'c' : 'soft'} o={o}>
        {label}
      </T>
    </g>
  )
}

export default function GitFanout({ narrow }: DiagramProps) {
  if (narrow) {
    const fs = 15
    const cw = fs * CW
    const x0 = 180 - (21 * cw) / 2
    const items = ['00', '01', '…', DIR, '…', 'fe', 'ff']
    const fw = 42
    const step = 48
    const fx0 = 180 - (items.length * step - (step - fw)) / 2
    const hot = fx0 + 3 * step + fw / 2
    return (
      <Svg w={360} h={484}>
        <T x={180} y={12} size={18} tone="soft" o={0}>
          an object’s SHA-1: 40 hex characters
        </T>
        <HashLine x={x0} y={42} size={fs} head={DIR} tail={FILE.slice(0, 19)} o={0} />
        <HashLine x={x0 + 2 * cw} y={64} size={fs} head="" tail={FILE.slice(19)} o={0} />
        <Line k="b1" pts={[[x0, 54], [x0 + 2 * cw, 54]]} tone="c" sw={2.2} o={1} />
        <Line k="b2a" pts={[[x0 + 2 * cw + 4, 54], [x0 + 21 * cw, 54]]} tone="soft" sw={1.6} o={1} />
        <T x={x0 - 4} y={102} a="start" size={18} tone="c" o={1}>
          first 2 → directory
        </T>
        <Line k="b2" pts={[[x0 + 2 * cw, 80], [x0 + 21 * cw, 80]]} tone="soft" sw={1.6} o={1} />
        <T x={x0 + 21 * cw} y={126} a="end" size={18} tone="soft" o={1}>
          remaining 38 → filename
        </T>
        <T x={fx0} y={170} a="start" mono tone="ink" o={2}>
          .git/objects/
        </T>
        {items.map((it, i) =>
          it === '…' ? (
            <T key={i} x={fx0 + i * step + fw / 2} y={208} mono tone="faint" o={3}>
              …
            </T>
          ) : (
            <Folder key={i} k={`f${i}`} x={fx0 + i * step} y={188} w={fw} label={it} hot={it === DIR} o={3} />
          )
        )}
        <T x={348} y={170} a="end" size={18} tone="soft" o={4}>
          256 directories: 00 … ff
        </T>
        <Arrow k="down" pts={[[hot, 228], [hot - 24, 286]]} tone="c" sw={2} o={5} />
        <Node k="file" x={24} y={292} w={312} h={76} hand="file inside 8d/" mono={[FILE.slice(0, 19), FILE.slice(19)]} size={17} tone="c" o={6} />
        <T x={180} y={394} mono size={13} tone="soft" o={7}>
          {`.git/objects/${DIR}/…`}
        </T>
        <T x={180} y={446} size={19} o={8}>
          {['instead of millions of files in one', 'directory: 256 that each stay small']}
        </T>
      </Svg>
    )
  }
  const fs = 15
  const cw = fs * CW
  const x0 = 360 - (40 * cw) / 2
  const items = ['00', '01', '02', '…', DIR, '…', 'fd', 'fe', 'ff']
  const fw = 48
  const step = 58
  const fx0 = 172
  const hot = fx0 + 4 * step + fw / 2
  return (
    <Svg w={720} h={344}>
      <T x={360} y={12} size={18} tone="soft" o={0}>
        an object’s SHA-1 hash: 40 hex characters
      </T>
      <HashLine x={x0} y={40} size={fs} head={DIR} tail={FILE} o={0} />
      <Line k="b1" pts={[[x0, 56], [x0 + 2 * cw, 56]]} tone="c" sw={2.4} o={1} />
      <T x={x0 + cw} y={78} size={19} tone="c" o={1}>
        first 2 → directory
      </T>
      <Line k="b2" pts={[[x0 + 2 * cw + 4, 56], [x0 + 40 * cw, 56]]} tone="soft" sw={1.6} o={1} />
      <T x={x0 + 21 * cw} y={78} size={19} tone="soft" o={1}>
        remaining 38 → filename
      </T>
      <T x={18} y={148} a="start" mono bold o={2}>
        .git/objects/
      </T>
      {items.map((it, i) =>
        it === '…' ? (
          <T key={i} x={fx0 + i * step + fw / 2} y={150} mono tone="faint" o={3}>
            …
          </T>
        ) : (
          <Folder key={i} k={`f${i}`} x={fx0 + i * step} y={128} w={fw} label={it} hot={it === DIR} o={3} />
        )
      )}
      <T x={fx0 + (items.length * step) / 2} y={186} size={18} tone="soft" o={4}>
        256 possible directories: 00 through ff
      </T>
      <Arrow k="up" curve pts={[[x0 + cw, 92], [hot - 60, 104], [hot - 8, 124]]} tone="c" sw={1.6} hs={9} o={4} />
      <Arrow k="down" pts={[[hot, 166], [hot, 226]]} tone="c" sw={2} o={5} />
      <Node k="file" x={hot - 190} y={232} w={380} h={58} hand="the file inside 8d/" mono={FILE} size={17} tone="c" o={6} />
      <T x={360} y={316} mono size={13} tone="soft" o={7}>
        {`.git/objects/${DIR}/${FILE}`}
      </T>
      <T x={118} y={262} size={18} o={8}>
        {['each subdirectory', 'stays manageably small']}
      </T>
    </Svg>
  )
}

import { Arrow, Box, Poly, Svg, T } from '../sketch'
import type { Tone } from '../sketch'
import type { DiagramProps } from '../sketch'
import { Cross } from '../parts'

/**
 * §5 — inode exhaustion, using the post's df -i line
 * (/dev/sda1  Inodes 6553600  IUsed 6553600  IFree 0  IUse% 100%) and "100 GB free".
 */
const INODES = 6553600
const IUSED = 6553600
const IUSE_PCT = Math.round((IUSED / INODES) * 100) // 100

function Grid({ k, x, y, w, h, cols, rows, used, tone, o }: { k: string; x: number; y: number; w: number; h: number; cols: number; rows: number; used: (i: number) => boolean; tone: Tone; o: number }) {
  const cw = w / cols
  const ch = h / rows
  const cells = []
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c
      const u = used(i)
      cells.push(
        <Box
          key={i}
          k={`${k}${i}`}
          x={x + c * cw + 2.5}
          y={y + r * ch + 2.5}
          w={cw - 5}
          h={ch - 5}
          tone={u ? tone : 'faint'}
          fill={u ? tone : undefined}
          fillStyle="solid"
          sw={1.1}
          r={0.6}
          o={o + r * 0.4}
          className={u ? 'sk--strong' : undefined}
        />
      )
    }
  return <g>{cells}</g>
}

// A handful of used data blocks (illustrative: the post only says "barely using any").
const SPARSE = new Set([0, 1, 2, 13, 26, 40])

function FileIcon({ k, x, y, o }: { k: string; x: number; y: number; o: number }) {
  return (
    <Poly
      k={k}
      pts={[
        [x, y],
        [x + 20, y],
        [x + 30, y + 10],
        [x + 30, y + 40],
        [x, y + 40],
      ]}
      tone="ink"
      o={o}
    />
  )
}

export default function Exhaustion({ narrow }: DiagramProps) {
  if (narrow) {
    return (
      <Svg w={360} h={600}>
        <T x={20} y={14} a="start" bold tone="b" o={0}>
          inode table
        </T>
        <T x={340} y={14} a="end" mono bold tone="b" o={0}>
          {`IUse% ${IUSE_PCT}%`}
        </T>
        <Grid k="ig" x={16} y={32} w={328} h={110} cols={10} rows={5} used={() => true} tone="b" o={1} />
        <T x={20} y={164} a="start" mono size={13} tone="soft" o={2}>
          {`IUsed ${IUSED} of ${INODES} · IFree 0`}
        </T>
        <T x={20} y={214} a="start" bold o={3}>
          data blocks
        </T>
        <T x={340} y={214} a="end" bold tone="p" o={3}>
          100 GB free
        </T>
        <Grid k="dg" x={16} y={232} w={328} h={110} cols={10} rows={5} used={(i) => SPARSE.has(i)} tone="p" o={4} />
        <T x={180} y={360} size={17} tone="faint" o={4}>
          (illustrative — barely any blocks used)
        </T>
        <FileIcon k="file" x={24} y={400} o={6} />
        <T x={70} y={420} a="start" size={19} o={6}>
          new file?
        </T>
        <Cross k="x" x={170} y={420} s={16} o={7} />
        <T x={180} y={466} mono bold tone="b" o={7}>
          No space left on device
        </T>
        <T x={180} y={520} size={19} tone="soft" o={8}>
          {['each file — even 0 bytes —', 'consumes one inode']}
        </T>
        <T x={180} y={576} size={17} tone="faint" o={8}>
          (numbers: the df -i output above)
        </T>
      </Svg>
    )
  }
  return (
    <Svg w={720} h={338}>
      <T x={20} y={16} a="start" bold size={22} tone="b" o={0}>
        inode table
      </T>
      <T x={330} y={16} a="end" mono bold size={15} tone="b" o={0}>
        {`IUse% ${IUSE_PCT}%`}
      </T>
      <Grid k="ig" x={16} y={36} w={316} h={150} cols={12} rows={6} used={() => true} tone="b" o={1} />
      <T x={20} y={206} a="start" mono size={13} tone="soft" o={2}>
        {`IUsed ${IUSED} of ${INODES} · IFree 0`}
      </T>
      <T x={392} y={16} a="start" bold size={22} o={3}>
        data blocks
      </T>
      <T x={704} y={16} a="end" bold size={22} tone="p" o={3}>
        100 GB free
      </T>
      <Grid k="dg" x={388} y={36} w={316} h={150} cols={12} rows={6} used={(i) => SPARSE.has(i)} tone="p" o={4} />
      <T x={546} y={206} size={17} tone="faint" o={4}>
        (illustrative — barely any blocks used)
      </T>
      <FileIcon k="file" x={24} y={244} o={6} />
      <T x={66} y={264} a="start" size={20} o={6}>
        new file?
      </T>
      <Arrow k="ar" pts={[[150, 264], [196, 264]]} tone="b" o={7} />
      <Cross k="x" x={214} y={264} s={16} o={7} />
      <T x={236} y={264} a="start" mono bold size={15} tone="b" o={7}>
        No space left on device
      </T>
      <T x={546} y={264} size={19} tone="soft" o={8}>
        {['each file — even 0 bytes —', 'consumes one inode']}
      </T>
      <T x={360} y={322} size={17} tone="faint" o={8}>
        numbers from the df -i output above
      </T>
    </Svg>
  )
}

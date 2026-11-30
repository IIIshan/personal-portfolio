import { Arrow, Box, Line, Svg, T } from '../sketch'
import type { DiagramProps } from '../sketch'

/** §2.1 — the Flask Dockerfile as a stack of read-only layers + the container's writable layer. */

const LAYERS: string[][] = [
  ['FROM python:3.10'],
  ['WORKDIR /app'],
  ['COPY . .'],
  ['RUN pip install -r requirements.txt'],
  ['ENTRYPOINT ["python"]'],
  ['CMD ["run.py"]'],
]

function Stack({ x, y, w, rowH, narrow }: { x: number; y: number; w: number; rowH: number; narrow: boolean }) {
  // Top of stack first: writable layer, then the Dockerfile from last to first instruction.
  const gap = 7
  const rows = [...LAYERS].reverse()
  const split = (l: string[]) => (narrow && l[0].startsWith('RUN pip') ? ['RUN pip install', '-r requirements.txt'] : l)
  let yy = y + rowH + 16
  return (
    <g>
      <Box k="wr" x={x} y={y} w={w} h={rowH} tone="c" fill="c" fillStyle="solid" dashed o={8} />
      <T x={x + w / 2} y={y + rowH / 2} tone="c" o={8}>
        thin writable layer
      </T>
      {rows.map((l, i) => {
        const lines = split(l)
        const h = lines.length > 1 ? rowH + 18 : rowH
        const top = yy
        yy += h + gap
        const n = LAYERS.length - i
        return (
          <g key={i}>
            <Box k={`ly${i}`} x={x} y={top} w={w} h={h} fill="faint" fillStyle="solid" o={LAYERS.length - i} />
            <T x={x + 18} y={top + h / 2} mono tone="faint" size={13} o={LAYERS.length - i}>
              {String(n)}
            </T>
            <T x={x + w / 2 + 8} y={top + h / 2} mono o={LAYERS.length - i}>
              {lines}
            </T>
          </g>
        )
      })}
    </g>
  )
}

export default function ImageLayers({ narrow }: DiagramProps) {
  if (narrow) {
    const x = 10
    const w = 340
    return (
      <Svg w={360} h={534}>
        <T x={180} y={16} tone="c" size={20}>
          docker run adds a thin writable layer
        </T>
        <Arrow k="a-run" pts={[[180, 34], [180, 50]]} tone="c" hs={9} o={8} />
        <Stack x={x} y={56} w={w} rowH={40} narrow />
        {/* bracket down the left: the read-only image */}
        <T x={180} y={440} size={20}>
          the image = read-only layers,
        </T>
        <T x={180} y={466} size={20}>
          one per instruction
        </T>
        <T x={180} y={506} size={18} tone="soft">
          {['the Dockerfile runs top to bottom;', 'each layer stacks on the last (1 = FROM)']}
        </T>
      </Svg>
    )
  }
  const x = 24
  const w = 380
  const top = 30
  return (
    <Svg w={720} h={372}>
      <Stack x={x} y={top} w={w} rowH={38} narrow={false} />
      {/* writable-layer callout */}
      <Arrow k="a-wr" pts={[[452, 49], [416, 49]]} tone="c" o={9} />
      <T x={462} y={38} a="start" tone="c" o={9}>
        docker run adds a thin
      </T>
      <T x={462} y={62} a="start" tone="c" o={9}>
        writable layer on top
      </T>
      {/* brace over the read-only image layers */}
      <Line
        k="brace"
        curve
        pts={[
          [414, 86],
          [424, 98],
          [424, 200],
          [436, 212],
          [424, 224],
          [424, 336],
          [414, 348],
        ]}
        tone="soft"
        o={9}
      />
      <T x={452} y={190} a="start" size={22} o={9}>
        the image: a stack of
      </T>
      <T x={452} y={216} a="start" size={22} o={9}>
        read-only layers
      </T>
      <T x={452} y={256} a="start" size={19} tone="soft" o={10}>
        each instruction stacks a
      </T>
      <T x={452} y={280} a="start" size={19} tone="soft" o={10}>
        layer on the last (1 = FROM)
      </T>
    </Svg>
  )
}

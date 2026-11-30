import { Box, Svg, T } from '../sketch'
import type { DiagramProps } from '../sketch'
import { Check, Dot } from '../parts'

/** §2.2 — edit the source, rebuild: what stays cached in each Dockerfile order. */

type State = 'cached' | 'changed' | 'rebuilt'
type Row = { text: string; state: State }

const NAIVE: Row[] = [
  { text: 'FROM python:3.10', state: 'cached' },
  { text: 'WORKDIR /app', state: 'cached' },
  { text: 'COPY . .', state: 'changed' },
  { text: 'RUN pip install -r requirements.txt', state: 'rebuilt' },
  { text: 'ENTRYPOINT ["python"]', state: 'rebuilt' },
  { text: 'CMD ["run.py"]', state: 'rebuilt' },
]

const GOOD: Row[] = [
  { text: 'FROM python:3.10', state: 'cached' },
  { text: 'WORKDIR /app', state: 'cached' },
  { text: 'COPY requirements.txt .', state: 'cached' },
  { text: 'RUN pip install -r requirements.txt', state: 'cached' },
  { text: 'COPY . .', state: 'changed' },
  { text: 'CMD ["python", "run.py"]', state: 'rebuilt' },
]

function Column({
  k,
  x,
  y,
  w,
  title,
  sub,
  rows,
  note,
  noteTone,
  narrow,
}: {
  k: string
  x: number
  y: number
  w: number
  title: string
  sub: string
  rows: Row[]
  note: string[]
  noteTone: 'b' | 'p'
  narrow: boolean
}) {
  // Phone: tighter rows so the whole comparison fits one screen.
  const rh = narrow ? 25 : 30
  const gap = narrow ? 4 : 6
  let yy = y + (narrow ? 48 : 58)
  return (
    <g>
      <T x={x + w / 2} y={y + 12} size={22} bold o={0}>
        {title}
      </T>
      <T x={x + w / 2} y={y + (narrow ? 33 : 38)} mono size={14} tone="faint" o={0}>
        {sub}
      </T>
      {rows.map((r, i) => {
        const two = r.text.startsWith('RUN pip')
        const h = two ? rh + 17 : rh
        const top = yy
        yy += h + gap
        const tone = r.state === 'cached' ? 'p' : 'b'
        const isPip = r.text.startsWith('RUN pip')
        return (
          <g key={i}>
            <Box
              k={`${k}${i}`}
              x={x + 30}
              y={top}
              w={w - 30}
              h={h}
              tone={isPip ? tone : 'soft'}
              sw={isPip ? 2.2 : 1.4}
              fill={tone}
              fillStyle="solid"
              o={i + 1}
            />
            {r.state === 'cached' ? (
              <Check k={`${k}c${i}`} x={x + 12} y={top + h / 2} o={i + 1} />
            ) : (
              <Dot k={`${k}d${i}`} x={x + 12} y={top + h / 2} d={r.state === 'changed' ? 15 : 11} o={i + 1} />
            )}
            <T x={x + 30 + (w - 30) / 2} y={top + h / 2} mono size={14} o={i + 1}>
              {two ? ['RUN pip install', '-r requirements.txt'] : r.text}
            </T>
            {r.state === 'changed' && (
              <T x={x + w - 10} y={top + h / 2} a="end" size={17} tone="b" o={i + 1}>
                ← edited
              </T>
            )}
          </g>
        )
      })}
      <T x={x + w / 2} y={yy + (narrow ? 12 : 18)} tone={noteTone} size={narrow ? 18 : 20} o={8}>
        {note}
      </T>
    </g>
  )
}

function Legend({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <Check k="lg-c" x={x + 8} y={y} o={9} />
      <T x={x + 22} y={y} a="start" size={18} tone="soft" o={9}>
        cached
      </T>
      <Dot k="lg-d" x={x + 98} y={y} d={11} o={9} />
      <T x={x + 110} y={y} a="start" size={18} tone="soft" o={9}>
        rebuilt (changed, or after a change)
      </T>
    </g>
  )
}

export default function LayerCache({ narrow }: DiagramProps) {
  if (narrow) {
    return (
      <Svg w={360} h={584}>
        <Column
          k="n"
          x={8}
          y={0}
          w={344}
          title="# Bad: install after COPY . ."
          sub="(the §2.1 order)"
          rows={NAIVE}
          note={['pip install re-runs on every source edit']}
          noteTone="b"
          narrow
        />
        <Column
          k="g"
          x={8}
          y={282}
          w={344}
          title="# Good: deps cached separately"
          sub="(the §2.2 order)"
          rows={GOOD}
          note={['pip install stays cached']}
          noteTone="p"
          narrow
        />
        <Legend x={20} y={572} />
      </Svg>
    )
  }
  return (
    <Svg w={720} h={371}>
      <Column
        k="n"
        x={6}
        y={6}
        w={340}
        title="# Bad: install after COPY . ."
        sub="(the §2.1 order)"
        rows={NAIVE}
        note={['pip install re-runs on every source edit']}
        noteTone="b"
        narrow={false}
      />
      <Column
        k="g"
        x={374}
        y={6}
        w={340}
        title="# Good: deps cached separately"
        sub="(the §2.2 order)"
        rows={GOOD}
        note={['pip install stays cached']}
        noteTone="p"
        narrow={false}
      />
      <Legend x={190} y={355} />
    </Svg>
  )
}

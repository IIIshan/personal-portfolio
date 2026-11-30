import { Arrow, Box, Line, Svg, T } from '../sketch'
import type { DiagramProps } from '../sketch'
import { Node } from '../parts'

/**
 * §7 — "Real numbers" callout: build stage ~600MB → production image ~55MB (91% reduction).
 * Bar lengths are computed from those two numbers, so the chart is to scale.
 */
const BUILD_MB = 600
const PROD_MB = 55
const REDUCTION = Math.round((1 - PROD_MB / BUILD_MB) * 100) // 91, as the post says

export default function MultiStage({ narrow }: DiagramProps) {
  if (narrow) {
    const x0 = 20
    const full = 316
    const prodW = (full * PROD_MB) / BUILD_MB
    return (
      <Svg w={360} h={498}>
        <T x={x0} y={18} a="start" bold o={0}>
          stage 1 · build
        </T>
        <T x={x0 + full} y={18} a="end" mono bold o={0}>
          {`~${BUILD_MB} MB`}
        </T>
        <Box k="build" x={x0} y={38} w={full} h={112} tone="b" fill="b" o={1} />
        <T x={x0 + 14} y={62} a="start" mono o={2}>
          node:20-alpine
        </T>
        <T x={x0 + 14} y={90} a="start" size={19} o={2}>
          + dependencies + Vite build
        </T>
        <Node k="dist" x={x0 + full - 116} y={110} w={104} h={30} mono="/app/dist" tone="c" fill="c" fillStyle="solid" o={3} />
        <Arrow
          k="copy"
          pts={[
            [x0 + full - 64, 146],
            [x0 + full - 64, 262],
            [x0 + prodW / 2, 262],
            [x0 + prodW / 2, 290],
          ]}
          tone="c"
          sw={2}
          o={4}
        />
        <T x={x0 + full - 80} y={204} a="end" mono tone="c" o={4}>
          {['COPY --from=build', '/app/dist /srv']}
        </T>
        <Box k="ghost" x={x0} y={296} w={full} h={44} tone="faint" dashed o={5} />
        <Box k="prod" x={x0} y={296} w={prodW} h={44} tone="p" fill="p" sw={2} o={5} />
        <T x={x0 + prodW + 12} y={318} a="start" size={19} o={6}>
          caddy:2-alpine + static files
        </T>
        <T x={x0} y={364} a="start" bold o={5}>
          stage 2 · serve
        </T>
        <T x={x0 + full} y={364} a="end" mono bold tone="p" o={5}>
          {`~${PROD_MB} MB`}
        </T>
        <T x={180} y={414} size={34} bold tone="p" o={7}>
          {`${REDUCTION}% reduction`}
        </T>
        <T x={180} y={454} size={19} tone="b" o={8}>
          the build tools stay behind
        </T>
        <T x={180} y={482} size={17} tone="faint" o={8}>
          bar lengths to scale
        </T>
      </Svg>
    )
  }
  const base = 316
  const full = 246
  const prodH = (full * PROD_MB) / BUILD_MB
  const b = { x: 52, w: 210 }
  const p = { x: 470, w: 190 }
  return (
    <Svg w={720} h={350}>
      <Line k="axis" pts={[[24, base], [700, base + 2]]} tone="soft" o={0} />
      <T x={b.x + b.w / 2} y={base - full - 20} mono bold size={16} o={1}>
        {`~${BUILD_MB} MB`}
      </T>
      <Box k="build" x={b.x} y={base - full} w={b.w} h={full} tone="b" fill="b" o={1} />
      <T x={b.x + b.w / 2} y={base - full + 34} mono o={2}>
        node:20-alpine
      </T>
      <T x={b.x + b.w / 2} y={base - full + 64} size={20} o={2}>
        {['+ dependencies', '+ Vite build']}
      </T>
      <T x={b.x + b.w / 2} y={base - full + 140} size={19} tone="b" o={3}>
        {['the build tools', 'stay behind']}
      </T>
      <Node k="dist" x={b.x + 60} y={base - 46} w={130} h={32} mono="/app/dist" tone="c" fill="c" fillStyle="solid" o={3} />
      <T x={b.x + b.w / 2} y={base + 20} size={19} tone="soft" o={1}>
        stage 1 · build
      </T>
      <Arrow
        k="copy"
        curve
        pts={[
          [b.x + 194, base - 32],
          [330, base - 96],
          [440, base - 90],
          [p.x + 34, base - prodH - 6],
        ]}
        tone="c"
        sw={2}
        o={4}
      />
      <T x={366} y={150} mono tone="c" o={4}>
        {['COPY --from=build', '/app/dist /srv']}
      </T>
      <Box k="ghost" x={p.x} y={base - full} w={p.w} h={full} tone="faint" dashed o={5} />
      <T x={p.x + p.w / 2} y={base - full + 46} size={36} bold tone="p" o={7}>
        {`${REDUCTION}%`}
      </T>
      <T x={p.x + p.w / 2} y={base - full + 80} size={20} tone="p" o={7}>
        reduction
      </T>
      <T x={p.x + p.w / 2 + 24} y={base - prodH - 74} size={19} o={6}>
        {['caddy:2-alpine', '+ static files']}
      </T>
      <T x={p.x + p.w / 2 + 24} y={base - prodH - 24} mono bold size={16} tone="p" o={6}>
        {`~${PROD_MB} MB`}
      </T>
      <Box k="prod" x={p.x} y={base - prodH} w={p.w} h={prodH} tone="p" fill="p" sw={2} o={5} />
      <T x={p.x + p.w / 2} y={base + 20} size={19} tone="soft" o={5}>
        stage 2 · serve
      </T>
      <T x={706} y={base - full - 20} a="end" size={16} tone="faint" o={8}>
        bars to scale
      </T>
    </Svg>
  )
}

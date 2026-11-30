import { Box, Line, Packet, Svg, T } from '../sketch'
import type { DiagramProps } from '../sketch'
import { Node } from '../parts'

/** §4.1–4.2 — docker0 bridge, veth pairs, and container-to-container traffic. */

function Layout({ W, cw, gapX, narrow }: { W: number; cw: number; gapX: number; narrow: boolean }) {
  const pad = narrow ? 10 : 16
  const xs = [W / 2 - gapX / 2 - cw, W / 2 + gapX / 2]
  const names = ['container A', 'container B']
  const ctTop = 46
  const ctH = 100
  const ethW = narrow ? 76 : 90
  const vethY = 204
  const brY = 262
  const brH = 46
  const cx = xs.map((x) => x + cw / 2)
  const route: [number, number][] = [
    [cx[0], ctTop + ctH - 18],
    [cx[0], brY + brH / 2],
    [cx[1], brY + brH / 2],
    [cx[1], ctTop + ctH - 18],
  ]
  return (
    <g>
      <Box k="host" x={4} y={6} w={W - 8} h={brY + brH + (narrow ? 70 : 58)} dashed tone="soft" o={0} />
      <T x={pad + 8} y={24} a="start" size={20} tone="soft" o={0}>
        host
      </T>
      {xs.map((x, i) => (
        <g key={i}>
          <Box k={`ct${i}`} x={x} y={ctTop} w={cw} h={ctH} o={1 + i} />
          <T x={x + cw / 2} y={ctTop + 22} bold o={1 + i}>
            {names[i]}
          </T>
          {/* veth pair: eth0 inside the container, vethXXX on the host */}
          <Line k={`cable${i}`} pts={[[cx[i], ctTop + ctH - 6], [cx[i] + 3, vethY]]} tone="a" sw={3} o={3 + i} />
          <Line k={`plug${i}`} pts={[[cx[i], vethY + 32], [cx[i] - 1, brY]]} tone="a" sw={3} o={4 + i} />
          <Node k={`eth${i}`} x={cx[i] - ethW / 2} y={ctTop + ctH - 34} w={ethW} h={28} mono="eth0" fill="a" fillStyle="solid" tone="a" o={2 + i} />
          <Node k={`veth${i}`} x={cx[i] - ethW / 2 - 6} y={vethY} w={ethW + 12} h={32} mono="vethXXX" fill="a" fillStyle="solid" tone="a" o={4 + i} />
        </g>
      ))}
      <T x={W / 2} y={narrow ? 170 : 166} tone="a" size={narrow ? 18 : 20} o={5}>
        {narrow ? ['veth pairs:', 'virtual cables'] : 'veth pair = a virtual cable'}
      </T>
      <Box k="br" x={xs[0] - 10} y={brY} w={xs[1] + cw - xs[0] + 20} h={brH} tone="c" fill="c" o={6} />
      <T x={W / 2} y={brY + brH / 2} mono bold o={6}>
        docker0 · 172.17.0.1
      </T>
      <T x={W / 2} y={brY + brH + 24} size={19} tone="soft" o={7}>
        {narrow ? 'a virtual switch · 172.17.0.0/16' : 'a virtual switch — containers get IPs from 172.17.0.0/16'}
      </T>
      <Packet pts={route} tone="p" delay={1.6} dur={2.6} />
    </g>
  )
}

export default function BridgeVeth({ narrow }: DiagramProps) {
  if (narrow) {
    return (
      <Svg w={360} h={406}>
        <Layout W={360} cw={150} gapX={24} narrow />
      </Svg>
    )
  }
  return (
    <Svg w={720} h={380}>
      <Layout W={720} cw={230} gapX={150} narrow={false} />
    </Svg>
  )
}

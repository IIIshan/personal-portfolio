import { Arrow, Box, Packet, Svg, T } from '../sketch'
import type { DiagramProps } from '../sketch'
import { Node } from '../parts'

/** §4.3 — docker run -p 80:80: the request path through the host; the response retraces it. */

type Pt = [number, number]

/** One hop: request arrow (ink) a→b, response arrow (cyan, dashed) b→a, side by side. */
function Hop({ k, a, b, o, gap = 6 }: { k: string; a: Pt; b: Pt; o: number; gap?: number }) {
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  const len = Math.hypot(dx, dy) || 1
  const nx = (-dy / len) * gap
  const ny = (dx / len) * gap
  return (
    <g>
      <Arrow k={`${k}q`} pts={[[a[0] - nx, a[1] - ny], [b[0] - nx, b[1] - ny]]} o={o} hs={10} />
      <Arrow k={`${k}r`} pts={[[b[0] + nx, b[1] + ny], [a[0] + nx, a[1] + ny]]} tone="a" dashed o={o + 6} hs={9} sw={1.4} />
    </g>
  )
}

function Key({ x, y, narrow }: { x: number; y: number; narrow: boolean }) {
  const x2 = narrow ? x : x + 140
  const y2 = narrow ? y + 26 : y
  return (
    <g>
      <Arrow k="kq" pts={[[x, y], [x + 34, y]]} o={9} hs={9} />
      <T x={x + 44} y={y} a="start" size={18} tone="soft" o={9}>
        request
      </T>
      <Arrow k="kr" pts={[[x2 + 34, y2], [x2, y2]]} tone="a" dashed o={9} hs={9} sw={1.4} />
      <T x={x2 + 44} y={y2} a="start" size={18} tone="a" o={9}>
        response: the same path, reversed
      </T>
    </g>
  )
}

function Wide() {
  const r1 = 74
  const r2 = 236
  const H = 54
  const client = { x: 10, w: 110 }
  const eth = { x: 200, w: 150 }
  const ipt = { x: 420, w: 270 }
  const br = { x: 500, w: 190 }
  const veth = { x: 340, w: 110 }
  const ct = { x: 166, w: 130 }
  const dropX = ipt.x + ipt.w / 2 + 40
  const req: Pt[] = [
    [client.x + client.w, r1],
    [dropX, r1],
    [dropX, r2],
    [ct.x + ct.w / 2, r2],
  ]
  return (
    <Svg w={720} h={350}>
      <Box k="host" x={170} y={18} w={540} h={290} dashed tone="soft" o={0} />
      <T x={696} y={292} a="end" size={20} tone="soft" o={0}>
        host
      </T>
      <Node k="client" x={client.x} y={r1 - H / 2} w={client.w} h={H} title="client" o={1} />
      <Hop k="h1" a={[client.x + client.w + 4, r1]} b={[eth.x - 6, r1]} o={2} />
      <Node k="eth" x={eth.x} y={r1 - H / 2} w={eth.w} h={H} title="host eth0" mono="port 80" o={2} />
      <Hop k="h2" a={[eth.x + eth.w + 4, r1]} b={[ipt.x - 6, r1]} o={3} />
      <Node
        k="ipt"
        x={ipt.x}
        y={r1 - H / 2 - 8}
        w={ipt.w}
        h={H + 16}
        title="iptables DNAT rule"
        mono="host :80 → 172.17.0.2:80"
        tone="b"
        fill="b"
        fillStyle="solid"
        o={3}
      />
      <Hop k="h3" a={[dropX, r1 + H / 2 + 12]} b={[dropX, r2 - H / 2 - 6]} o={4} />
      <Node k="br" x={br.x} y={r2 - H / 2} w={br.w} h={H} title="docker0" mono="172.17.0.1" tone="c" fill="c" o={4} />
      <Hop k="h4" a={[br.x - 4, r2]} b={[veth.x + veth.w + 6, r2]} o={5} />
      <Node k="veth" x={veth.x} y={r2 - 20} w={veth.w} h={40} mono="vethXXX" tone="a" fill="a" fillStyle="solid" o={5} />
      <Hop k="h5" a={[veth.x - 4, r2]} b={[ct.x + ct.w + 6, r2]} o={6} />
      <Box k="ctbox" x={ct.x - 2} y={r2 - H / 2 - 34} w={ct.w + 4} h={H + 44} tone="c" o={6} />
      <T x={ct.x + ct.w / 2} y={r2 - H / 2 - 18} size={18} tone="c" o={6}>
        container
      </T>
      <Node k="ct" x={ct.x + 8} y={r2 - H / 2 + 2} w={ct.w - 16} h={H - 4} title="eth0" mono="172.17.0.2:80" msize={13} tone="a" o={6} />
      <Key x={200} y={330} narrow={false} />
      <Packet pts={req} tone="p" delay={1.8} dur={2.8} />
      <Packet pts={[...req].reverse()} tone="a" delay={4.9} dur={2.4} />
    </Svg>
  )
}

function Narrow() {
  const cx = 180
  const w = 250
  const steps = [
    { k: 'client', y: 10, h: 46, title: 'client' },
    { k: 'eth', y: 96, h: 54, title: 'host eth0', mono: 'port 80' },
    { k: 'ipt', y: 182, h: 64, title: 'iptables DNAT', mono: 'host :80 → 172.17.0.2:80', tone: 'b' as const, fill: 'b' as const, fs: 'solid' as const },
    { k: 'br', y: 278, h: 54, title: 'docker0', mono: '172.17.0.1', tone: 'c' as const, fill: 'c' as const, fs: 'hachure' as const },
    { k: 'veth', y: 364, h: 40, mono: 'vethXXX', tone: 'a' as const, fill: 'a' as const, fs: 'solid' as const },
    { k: 'ct', y: 466, h: 54, title: 'eth0', mono: '172.17.0.2:80', tone: 'a' as const },
  ]
  const route: Pt[] = [
    [cx, steps[0].y + steps[0].h / 2],
    [cx, steps[5].y + steps[5].h / 2],
  ]
  return (
    <Svg w={360} h={612}>
      <Box k="host" x={12} y={68} w={336} h={474} dashed tone="soft" o={0} />
      <T x={338} y={84} a="end" size={18} tone="soft" o={0}>
        host
      </T>
      <Box k="ctbox" x={cx - w / 2 - 10} y={436} w={w + 20} h={96} tone="c" o={6} />
      <T x={cx - w / 2} y={450} a="start" size={17} tone="c" o={6}>
        container
      </T>
      {steps.map((s, i) => (
        <g key={s.k}>
          {i < steps.length - 1 && <Hop k={`h${i}`} a={[cx, s.y + s.h + 4]} b={[cx, steps[i + 1].y - (i === 4 ? 36 : 6)]} o={i + 1} gap={9} />}
          <Node k={s.k} x={cx - w / 2} y={s.y} w={w} h={s.h} title={s.title} mono={s.mono} tone={s.tone} fill={s.fill} fillStyle={s.fs} o={i + 1} />
        </g>
      ))}
      <Key x={24} y={570} narrow />
      <Packet pts={route} tone="p" delay={1.8} dur={2.8} />
      <Packet pts={[...route].reverse()} tone="a" delay={4.9} dur={2.4} />
    </Svg>
  )
}

export default function PortMapping({ narrow }: DiagramProps) {
  return narrow ? <Narrow /> : <Wide />
}

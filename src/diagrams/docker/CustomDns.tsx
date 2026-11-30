import { Arrow, Box, Packet, Svg, T } from '../sketch'
import type { DiagramProps } from '../sketch'
import { Cross, Node } from '../parts'

/** §4.4 — default bridge (IP only) vs a custom network with embedded DNS. */

function DefaultBridge({ x, y, w }: { x: number; y: number; w: number }) {
  const bw = Math.min(70, (w - 70) / 2)
  const x1 = x + 12 + bw
  const x2 = x + w - 12 - bw
  const mid = x + w / 2
  return (
    <g>
      <T x={mid} y={y + 12} size={20} bold o={0}>
        default bridge
      </T>
      <Node k="dA" x={x + 8} y={y + 32} w={bw} h={66} hand="A" textTone="ink" o={1} />
      <Node k="dB" x={x + w - 8 - bw} y={y + 32} w={bw} h={66} hand="B" textTone="ink" o={1} />
      {/* by IP: works */}
      <T x={mid} y={y + 40} size={16} tone="p" o={2}>
        by IP
      </T>
      <Arrow k="dq" pts={[[x1, y + 54], [x2, y + 54]]} tone="p" hs={8} o={2} />
      {/* by name: no DNS */}
      <T x={mid} y={y + 70} size={16} tone="b" o={2}>
        by name
      </T>
      <Arrow k="dn" pts={[[x1, y + 84], [x2, y + 84]]} tone="soft" dashed hs={8} o={2} />
      <Cross k="dx" x={mid} y={y + 84} s={10} o={3} />
      <T x={mid} y={y + 116} size={18} tone="b" o={3}>
        no DNS by name
      </T>
    </g>
  )
}

export default function CustomDns({ narrow }: DiagramProps) {
  if (narrow) {
    const api = { x: 22, y: 210, w: 316, h: 160 }
    const db = { x: 90, y: 456, w: 180, h: 70 }
    return (
      <Svg w={360} h={560}>
        <Box k="dbr" x={60} y={4} w={240} h={140} tone="faint" dashed o={0} />
        <DefaultBridge x={70} y={10} w={220} />
        <Box k="net" x={8} y={162} w={344} h={388} tone="c" dashed o={3} />
        <T x={180} y={180} mono tone="c" o={3}>
          backend · 10.0.0.0/24
        </T>
        <Box k="api" x={api.x} y={api.y} w={api.w} h={api.h} o={4} />
        <T x={api.x + 14} y={api.y + 20} a="start" bold o={4}>
          api
        </T>
        <Node k="dns" x={api.x + 30} y={api.y + 96} w={api.w - 60} h={50} title="embedded DNS" mono="127.0.0.11" tone="c" fill="c" fillStyle="solid" o={5} />
        <Arrow k="q" pts={[[api.x + 90, api.y + 36], [api.x + 90, api.y + 92]]} o={6} />
        <T x={api.x + 100} y={api.y + 52} a="start" mono o={6}>
          nslookup db
        </T>
        <Arrow k="r" pts={[[api.x + 240, api.y + 92], [api.x + 240, api.y + 36]]} tone="p" o={7} />
        <T x={api.x + 230} y={api.y + 78} a="end" mono tone="p" o={7}>
          10.0.0.3
        </T>
        <Arrow k="c" pts={[[180, api.y + api.h + 4], [180, db.y - 6]]} tone="p" sw={2.2} o={8} />
        <T x={190} y={api.y + api.h + 40} a="start" mono tone="p" o={8}>
          db:3306
        </T>
        <Node k="db" x={db.x} y={db.y} w={db.w} h={db.h} title="db" mono="10.0.0.3" o={8} />
        <Packet pts={[[180, api.y + api.h], [180, db.y + 10]]} tone="p" delay={2.6} dur={1.4} />
      </Svg>
    )
  }
  const api = { x: 240, y: 64, w: 250, h: 220 }
  const db = { x: 572, y: 120, w: 126, h: 80 }
  return (
    <Svg w={720} h={310}>
      <Box k="dbr" x={6} y={64} w={196} h={150} tone="faint" dashed o={0} />
      <DefaultBridge x={10} y={74} w={188} />
      <Box k="net" x={222} y={12} w={492} h={290} tone="c" dashed o={3} />
      <T x={468} y={36} mono tone="c" o={3}>
        custom network: backend · 10.0.0.0/24
      </T>
      <Box k="api" x={api.x} y={api.y} w={api.w} h={api.h} o={4} />
      <T x={api.x + 16} y={api.y + 22} a="start" bold o={4}>
        api
      </T>
      <Node k="dns" x={api.x + 20} y={api.y + 150} w={api.w - 40} h={54} title="embedded DNS" mono="127.0.0.11" tone="c" fill="c" fillStyle="solid" o={5} />
      <Arrow k="q" pts={[[api.x + 56, api.y + 44], [api.x + 56, api.y + 144]]} o={6} />
      <T x={api.x + 66} y={api.y + 78} a="start" mono size={13.5} o={6}>
        nslookup db
      </T>
      <Arrow k="r" pts={[[api.x + 190, api.y + 144], [api.x + 190, api.y + 44]]} tone="p" o={7} />
      <T x={api.x + 180} y={api.y + 110} a="end" mono size={13.5} tone="p" o={7}>
        10.0.0.3
      </T>
      <Arrow k="c" pts={[[api.x + api.w + 4, 160], [db.x - 6, 160]]} tone="p" sw={2.2} o={8} />
      <T x={(api.x + api.w + db.x) / 2} y={140} mono tone="p" o={8}>
        db:3306
      </T>
      <Node k="db" x={db.x} y={db.y} w={db.w} h={db.h} title="db" mono="10.0.0.3" o={8} />
      <T x={db.x + db.w / 2} y={236} size={18} tone="soft" o={9}>
        {['reached by name —', 'no hardcoded IPs']}
      </T>
      <Packet pts={[[api.x + api.w, 160], [db.x + 6, 160]]} tone="p" delay={2.6} dur={1.2} />
    </Svg>
  )
}

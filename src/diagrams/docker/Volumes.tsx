import { Arrow, Box, Svg, T } from '../sketch'
import type { DiagramProps } from '../sketch'
import { Check, Node } from '../parts'

/** §5 — writable layer dies with the container; named volume vs bind mount live outside it. */

function Container({ x, y, w }: { x: number; y: number; w: number }) {
  return (
    <g>
      <Box k="ct" x={x} y={y} w={w} h={150} o={0} />
      <T x={x + 16} y={y + 20} a="start" bold o={0}>
        container: db
      </T>
      <Node
        k="wl"
        x={x + 14}
        y={y + 38}
        w={w - 28}
        h={46}
        hand={['writable layer — deleted', 'when the container is removed']}
        textTone="b"
        tone="b"
        dashed
        size={18}
        o={1}
      />
      <Node k="mp" x={x + w / 2 - 90} y={y + 100} w={180} h={36} mono="/var/lib/mysql" tone="c" fill="c" fillStyle="solid" o={2} />
    </g>
  )
}

function Option({
  k,
  x,
  y,
  w,
  title,
  path,
  lines,
  good,
  bad,
  o,
}: {
  k: string
  x: number
  y: number
  w: number
  title: string
  path: string[]
  lines: string[]
  good?: string
  bad?: string
  o: number
}) {
  return (
    <g>
      <Box k={k} x={x} y={y} w={w} h={150} tone="c" fill="c" fillStyle="solid" o={o} />
      <T x={x + w / 2} y={y + 20} bold size={22} o={o}>
        {title}
      </T>
      <T x={x + w / 2} y={y + 50 + (path.length - 1) * 9} mono o={o}>
        {path}
      </T>
      <T x={x + w / 2} y={y + 92} size={18} tone="soft" o={o + 1}>
        {lines}
      </T>
      {good && (
        <g>
          <Check k={`${k}ok`} x={x + 22} y={y + 128} o={o + 1} />
          <T x={x + 36} y={y + 128} a="start" size={18} tone="p" o={o + 1}>
            {good}
          </T>
        </g>
      )}
      {bad && (
        <T x={x + w / 2} y={y + 128} size={18} tone="b" o={o + 1}>
          {bad}
        </T>
      )}
    </g>
  )
}

export default function Volumes({ narrow }: DiagramProps) {
  if (narrow) {
    return (
      <Svg w={360} h={560}>
        <Container x={14} y={4} w={332} />
        <Arrow k="a1" pts={[[120, 160], [120, 200]]} tone="c" head="both" o={3} />
        <Arrow k="a2" pts={[[338, 160], [338, 414], [324, 414]]} tone="c" head="both" o={4} />
        <T x={136} y={180} a="start" size={17} tone="soft" o={3}>
          either one
        </T>
        <Option
          k="nv"
          x={8}
          y={206}
          w={312}
          title="named volume"
          path={['mysql_data']}
          lines={['Docker manages the location,', 'typically /var/lib/docker/volumes/']}
          good="survives container removal"
          o={3}
        />
        <Option
          k="bm"
          x={8}
          y={390}
          w={312}
          title="bind mount"
          path={['/home/deploy/data/mysql']}
          lines={['you control exactly where', 'the data lives on the host']}
          bad="host-path dependency"
          o={5}
        />
      </Svg>
    )
  }
  return (
    <Svg w={720} h={402}>
      <Container x={190} y={4} w={340} />
      <Arrow k="a1" pts={[[300, 160], [184, 232]]} tone="c" head="both" o={3} />
      <Arrow k="a2" pts={[[420, 160], [536, 232]]} tone="c" head="both" o={4} />
      <T x={360} y={180} size={18} tone="soft" o={3}>
        either one
      </T>
      <Box k="host" x={4} y={202} w={712} h={196} dashed tone="soft" o={2} />
      <T x={20} y={222} a="start" size={18} tone="soft" o={2}>
        host
      </T>
      <Option
        k="nv"
        x={24}
        y={238}
        w={320}
        title="named volume"
        path={['mysql_data']}
        lines={['Docker manages the location,', 'typically /var/lib/docker/volumes/']}
        good="survives container removal"
        o={3}
      />
      <Option
        k="bm"
        x={376}
        y={238}
        w={320}
        title="bind mount"
        path={['/home/deploy/data/mysql']}
        lines={['you control exactly where', 'the data lives on the host']}
        bad="host-path dependency → can break portability"
        o={5}
      />
    </Svg>
  )
}

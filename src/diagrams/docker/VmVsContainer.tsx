import { Box, Line, Svg, T } from '../sketch'
import type { DiagramProps } from '../sketch'

/** §1 — VMs each carry a guest OS; containers are processes on one shared kernel. */

function VmPanel({ x, y, w }: { x: number; y: number; w: number }) {
  const col = (w - 50) / 2
  const cx = [x + 15 + col / 2, x + 35 + col * 1.5]
  return (
    <g>
      <T x={x + w / 2} y={y + 14} size={25} bold o={0}>
        virtual machines
      </T>
      {cx.map((c, i) => (
        <g key={i}>
          <Box k={`vm-app${i}`} x={c - col / 2} y={y + 40} w={col} h={40} o={1 + i} />
          <T x={c} y={y + 60} o={1 + i}>
            app
          </T>
          <Box k={`vm-os${i}`} x={c - col / 2} y={y + 88} w={col} h={56} fill="b" o={2 + i} />
          <T x={c} y={y + 116} o={2 + i}>
            guest OS
          </T>
        </g>
      ))}
      <Box k="vm-host" x={x + 8} y={y + 154} w={w - 16} h={40} fill="faint" o={4} />
      <T x={x + w / 2} y={y + 174} o={4}>
        host
      </T>
      <T x={x + w / 2} y={y + 216} tone="b" size={20} o={5}>
        each VM carries its own guest OS
      </T>
    </g>
  )
}

function ContainerPanel({ x, y, w }: { x: number; y: number; w: number }) {
  const col = (w - 46) / 2
  const xs = [x + 12, x + 34 + col]
  return (
    <g>
      <T x={x + w / 2} y={y + 14} size={25} bold o={0} tone="c">
        containers
      </T>
      {xs.map((fx, i) => (
        <g key={i}>
          <Box k={`ct-ns${i}`} x={fx} y={y + 34} w={col} h={112} dashed tone="c" o={2 + i} />
          <Box k={`ct-app${i}`} x={fx + 14} y={y + 46} w={col - 28} h={40} o={1 + i} />
          <T x={fx + col / 2} y={y + 66} o={1 + i}>
            app
          </T>
          <T x={fx + col / 2} y={y + 104} size={19} tone="soft" o={2 + i}>
            just a process
          </T>
          <T x={fx + col / 2} y={y + 130} size={14} mono tone="c" o={3 + i}>
            namespaces
          </T>
        </g>
      ))}
      <Box k="ct-kernel" x={x + 8} y={y + 154} w={w - 16} h={40} fill="c" o={4} />
      <T x={x + w / 2} y={y + 174} o={4}>
        one shared host kernel
      </T>
      <T x={x + w / 2} y={y + 216} tone="p" size={20} o={5}>
        no guest OS — starts in milliseconds
      </T>
    </g>
  )
}

function Legend({ x, y, w, stacked }: { x: number; y: number; w: number; stacked: boolean }) {
  const colW = stacked ? w : w / 2
  const x2 = stacked ? x : x + colW
  const y2 = stacked ? y + 62 : y
  const subY = stacked ? 37 : 44
  return (
    <g>
      <Box k="lg-ns" x={x + 6} y={y + 2} w={22} h={22} dashed tone="c" o={6} />
      <T x={x + 40} y={y + 13} a="start" o={6}>
        namespaces = what it can see
      </T>
      <T x={x + 40} y={y + subY} a="start" size={stacked ? 17 : 19} tone="soft" o={6}>
        {stacked ? 'its own PID tree, network, mount points, users' : 'its own PID tree, network stack, mount points, users'}
      </T>
      <Box k="lg-cg" x={x2 + 6} y={y2 + 2} w={22} h={22} o={7} />
      <Box k="lg-cg-f" x={x2 + 8} y={y2 + 12} w={18} h={11} fill="p" fillStyle="solid" tone="p" sw={1} o={7} />
      <Line k="lg-cg-cap" pts={[[x2 + 2, y2 + 9], [x2 + 32, y2 + 9]]} tone="b" sw={2} o={7} />
      <T x={x2 + 40} y={y2 + 13} a="start" o={7}>
        cgroups = what it can use
      </T>
      <T x={x2 + 40} y={y2 + subY} a="start" size={stacked ? 17 : 19} tone="soft" o={7}>
        CPU, memory, I/O — limited
      </T>
    </g>
  )
}

export default function VmVsContainer({ narrow }: DiagramProps) {
  if (narrow) {
    return (
      <Svg w={360} h={572}>
        <VmPanel x={6} y={0} w={348} />
        <ContainerPanel x={6} y={234} w={348} />
        <Legend x={8} y={466} w={344} stacked />
      </Svg>
    )
  }
  return (
    <Svg w={720} h={340}>
      <VmPanel x={4} y={0} w={330} />
      <Line k="divider" pts={[[352, 20], [354, 230]]} tone="faint" o={0} />
      <ContainerPanel x={372} y={0} w={344} />
      <Legend x={14} y={264} w={700} stacked={false} />
    </Svg>
  )
}

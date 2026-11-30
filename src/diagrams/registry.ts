import type { ComponentType } from 'react'
import type { DiagramProps } from './sketch'
import VmVsContainer from './docker/VmVsContainer'
import ImageLayers from './docker/ImageLayers'
import LayerCache from './docker/LayerCache'
import BridgeVeth from './docker/BridgeVeth'
import PortMapping from './docker/PortMapping'
import CustomDns from './docker/CustomDns'
import Volumes from './docker/Volumes'
import MultiStage from './docker/MultiStage'
import ThreeThings from './inodes/ThreeThings'
import DiskLayout from './inodes/DiskLayout'
import PathWalk from './inodes/PathWalk'
import Pointers from './inodes/Pointers'
import Exhaustion from './inodes/Exhaustion'
import GitFanout from './inodes/GitFanout'
import Links from './inodes/Links'

/** Diagram id (referenced by { type: 'diagram' } blocks in content.ts) → drawing. */
export const DIAGRAMS: Record<string, ComponentType<DiagramProps>> = {
  'docker-vm-vs-container': VmVsContainer,
  'docker-image-layers': ImageLayers,
  'docker-layer-cache': LayerCache,
  'docker-bridge-veth': BridgeVeth,
  'docker-port-mapping': PortMapping,
  'docker-custom-dns': CustomDns,
  'docker-volumes': Volumes,
  'docker-multistage': MultiStage,
  'inode-three-things': ThreeThings,
  'inode-disk-layout': DiskLayout,
  'inode-path-walk': PathWalk,
  'inode-pointers': Pointers,
  'inode-exhaustion': Exhaustion,
  'inode-git-fanout': GitFanout,
  'inode-links': Links,
}

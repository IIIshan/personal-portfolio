// ─────────────────────────────────────────────────────────────────────────────
// Diagram metadata that ships in the main bundle: the screen-reader takeaway
// and each layout's viewBox, so a figure reserves its exact height before its
// drawing code (rough.js + the Caveat font, a lazy chunk) has loaded.
// The drawings themselves live in registry.ts; Svg checks its size against
// this table in development.
// ─────────────────────────────────────────────────────────────────────────────

export interface DiagramMeta {
  /** Screen-reader takeaway (the figure is role="img", so this replaces its contents). */
  label: string
  /** viewBox [w, h] of the wide (side-by-side) layout. */
  wide: [number, number]
  /** viewBox [w, h] of the stacked phone layout. */
  narrow: [number, number]
}

/** Below this figure width the diagram switches to its stacked (phone) layout. */
export const NARROW_BELOW = 600

export const DIAGRAM_META: Record<string, DiagramMeta> = {
  // ── docker_deep_dive.md ──────────────────────────────────────────────────
  'docker-vm-vs-container': {
    wide: [720, 340],
    narrow: [360, 572],
    label:
      'Diagram: each virtual machine carries its own guest OS on the host, while containers are just processes sharing one host kernel, so there is no guest OS and they start in milliseconds. Namespaces limit what a container can see (its own PID tree, network stack, mount points, users); cgroups limit what it can use (CPU, memory, I/O).',
  },
  'docker-image-layers': {
    wide: [720, 372],
    narrow: [360, 534],
    label:
      'Diagram: the Flask image as a stack of six read-only layers, one per Dockerfile instruction, from FROM python:3.10 at the bottom to CMD ["run.py"] at the top. docker run adds a thin writable layer on top where runtime file changes go.',
  },
  'docker-layer-cache': {
    wide: [720, 371],
    narrow: [360, 584],
    label:
      'Diagram: after editing the source, both Dockerfiles rebuild from the changed COPY . . layer down. With COPY . . before RUN pip install, pip install re-runs on every edit; copying requirements.txt and installing first keeps the pip install layer cached.',
  },
  'docker-bridge-veth': {
    wide: [720, 380],
    narrow: [360, 406],
    label:
      'Diagram: on the host, the docker0 bridge at 172.17.0.1 acts as a virtual switch. Each container’s eth0 is one end of a veth pair; the other end, vethXXX, plugs into docker0. A packet from container A goes eth0, veth pair, docker0, another veth pair, container B’s eth0.',
  },
  'docker-port-mapping': {
    wide: [720, 350],
    narrow: [360, 612],
    label:
      'Diagram: a client request to host eth0 port 80 hits an iptables DNAT rule that forwards it to 172.17.0.2:80, through the docker0 bridge at 172.17.0.1 and vethXXX into the container’s eth0. The response follows the reverse path.',
  },
  'docker-custom-dns': {
    wide: [720, 310],
    narrow: [360, 560],
    label:
      'Diagram: on the default bridge containers reach each other only by IP, with no DNS. On the custom network backend (10.0.0.0/24), api asks the embedded DNS server at 127.0.0.11 for db, gets 10.0.0.3, and connects to db:3306 by name.',
  },
  'docker-volumes': {
    wide: [720, 402],
    narrow: [360, 560],
    label:
      'Diagram: the db container’s writable layer is deleted when the container is removed. Its /var/lib/mysql can instead be a named volume, mysql_data, whose location Docker manages (typically /var/lib/docker/volumes/) and which survives container removal, or a bind mount of /home/deploy/data/mysql, a host path you control at the cost of a host-path dependency.',
  },
  'docker-multistage': {
    wide: [720, 350],
    narrow: [360, 498],
    label:
      'Bar chart drawn to scale: the build stage (node:20-alpine, dependencies, Vite build) is about 600 MB; only /app/dist is copied with COPY --from=build into the production image (caddy:2-alpine plus static files), about 55 MB — a 91% reduction. The build tools stay behind.',
  },

  // ── linux_inodes.md ──────────────────────────────────────────────────────
  'inode-three-things': {
    wide: [720, 334],
    narrow: [360, 664],
    label:
      'Diagram: three separate things. The filename passwd is a directory entry in /etc pointing to inode 1835009. The inode holds the file type, permissions, owner UID and GID, size, timestamps, link count and pointers to data blocks, but no filename and no content. The content lives in data blocks 48291 through 48293.',
  },
  'inode-disk-layout': {
    wide: [720, 372],
    narrow: [360, 590],
    label:
      'Diagram, not to scale: a typical ext4 filesystem divides the disk into a boot block (the bootloader), the superblock (filesystem type, inode and block totals, free counts, block size, state), the inode table (an array of all inodes, where the inode number is the index, with inode 2 as the root directory) and data blocks, typically 4 KB. The inode count is fixed at mkfs, so you can run out of inodes with plenty of free space.',
  },
  'inode-path-walk': {
    wide: [720, 330],
    narrow: [360, 640],
    label:
      'Diagram: resolving /home/user/document.txt. Inode 2 is the root; its data holds home → 131073. Inode 131073 is /home; its data holds user → 262145. Inode 262145 is /home/user; its data holds document.txt → 393280. Inode 393280 points to the data blocks whose content is returned to cat. Every step reads an inode and then the data blocks it points to; permissions are checked at /home and /home/user.',
  },
  'inode-pointers': {
    wide: [720, 424],
    narrow: [360, 624],
    label:
      'Diagram: an inode’s 15 block pointers with 4 KB blocks and 1024 pointers per block. Pointers 1 to 12 are direct, covering 12 × 4 KB = 48 KB with no indirection. The 13th is single indirect (1024 × 4 KB = 4 MB), the 14th double indirect (1024 × 1024 × 4 KB = 4 GB) and the 15th triple indirect (1024 × 1024 × 1024 × 4 KB = 4 TB).',
  },
  'inode-exhaustion': {
    wide: [720, 338],
    narrow: [360, 600],
    label:
      'Diagram of the df -i output: the inode table is 100% used, 6553600 of 6553600 inodes with 0 free, while the data blocks still have 100 GB free. Creating a new file fails with No space left on device, because each file, even 0 bytes, consumes one inode.',
  },
  'inode-git-fanout': {
    wide: [720, 344],
    narrow: [360, 484],
    label:
      'Diagram: Git stores the object with hash 8d4ae0101c238b939f1c7d6118d042c1613917d5 at .git/objects/8d/4ae0101c238b939f1c7d6118d042c1613917d5. The first two hex characters pick one of 256 directories, 00 through ff; the remaining 38 are the filename, so each subdirectory stays small.',
  },
  'inode-links': {
    wide: [720, 284],
    narrow: [360, 572],
    label:
      'Diagram: two hard links are two directory entries pointing to one inode with a link count of 2; deleting one name drops it to 1 and the data stays until the count reaches 0. A symbolic link has its own inode whose data block holds the path to the target; if the target is deleted the symlink dangles and points to nothing.',
  },
}

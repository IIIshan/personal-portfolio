// ─────────────────────────────────────────────────────────────────────────────
// A tiny spring simulation for the vault graph (no d3). Every node is tied to
// an anchor — its place in the deterministic layout — so the graph always
// settles into the same picture; links are springs whose rest length is the
// anchor distance, so at rest they pull nothing out of shape. Physics only
// shows while something disturbs it: the opening settle, a dragged node
// tugging its neighbours, the cursor's field.
// ─────────────────────────────────────────────────────────────────────────────

export interface SimInput {
  id: string
  /** Anchor in world px (the settled layout). */
  ax: number
  ay: number
  r: number
}

export interface SimNode extends SimInput {
  x: number
  y: number
  vx: number
  vy: number
  /** 0..1 visibility: nodes fade in when added and out when removed. */
  alpha: number
  leaving: boolean
}

export interface SimLink {
  a: string
  b: string
}

export interface SimForces {
  /** Pull towards the anchor (Obsidian's "center force"). */
  anchor: number
  /** Link spring stiffness. */
  spring: number
  /** Extra clearance kept between nodes while they move, px. */
  repel: number
  /** Cursor field strength (0 = off). */
  field: number
}

export const DEFAULT_FORCES: SimForces = { anchor: 0.5, spring: 0.5, repel: 0.5, field: 0.5 }

const DAMPING = 0.84

export class GraphSim {
  nodes: SimNode[] = []
  byId = new Map<string, SimNode>()
  links: Array<{ a: SimNode; b: SimNode; rest: number }> = []
  forces: SimForces = { ...DEFAULT_FORCES }
  /** Pointer in world px (null when outside). */
  pointer: { x: number; y: number } | null = null
  /** World radius of the cursor field. */
  fieldRadius = 120
  hoverId: string | null = null
  dragId: string | null = null
  /** Set when anything moved during the last step. */
  energy = 0
  /**
   * Collision only runs around a drag (and fades out after it), so the
   * settled picture is exactly the anchored layout and the opening bloom
   * never jams two nodes that have to pass each other.
   */
  private collide = 0

  /**
   * Replace the data. Nodes that already exist keep their position and
   * velocity (so the graph morphs); new ones start at `spawn(id)`; vanished
   * ones fade out where they are.
   */
  setData(inputs: SimInput[], links: SimLink[], spawn: (id: string) => { x: number; y: number }) {
    const next = new Map<string, SimNode>()
    for (const inp of inputs) {
      const prev = this.byId.get(inp.id)
      if (prev) {
        Object.assign(prev, { ax: inp.ax, ay: inp.ay, r: inp.r, leaving: false })
        next.set(inp.id, prev)
      } else {
        const p = spawn(inp.id)
        next.set(inp.id, { ...inp, x: p.x, y: p.y, vx: 0, vy: 0, alpha: 0, leaving: false })
      }
    }
    for (const old of this.nodes) {
      if (!next.has(old.id) && old.alpha > 0.02) {
        old.leaving = true
        next.set(old.id, old)
      }
    }
    this.nodes = [...next.values()]
    this.byId = next
    this.links = links
      .map((l) => {
        const a = next.get(l.a)
        const b = next.get(l.b)
        return a && b ? { a, b, rest: Math.hypot(a.ax - b.ax, a.ay - b.ay) } : null
      })
      .filter((l): l is { a: SimNode; b: SimNode; rest: number } => l !== null)
    if (this.dragId && !next.has(this.dragId)) this.dragId = null
  }

  /** Jump every node to its anchor (reduced motion, or a settled first paint). */
  settle() {
    this.nodes = this.nodes.filter((n) => !n.leaving)
    this.byId = new Map(this.nodes.map((n) => [n.id, n]))
    for (const n of this.nodes) {
      n.x = n.ax
      n.y = n.ay
      n.vx = 0
      n.vy = 0
      n.alpha = 1
    }
    this.energy = 0
  }

  /** Collapse everything towards a point so the next steps play the opening. */
  implode(cx: number, cy: number, scale = 0.08) {
    this.nodes.forEach((n, i) => {
      // deterministic little swirl so the bloom is not a straight radial push
      const a = i * 2.399963
      n.x = cx + (n.ax - cx) * scale + Math.cos(a) * 6
      n.y = cy + (n.ay - cy) * scale + Math.sin(a) * 6
      n.vx = 0
      n.vy = 0
      n.alpha = Math.min(n.alpha, 0.15)
    })
  }

  /** Re-anchor a node where it was dropped (it stays; Obsidian does too). */
  pin(id: string, x: number, y: number) {
    const n = this.byId.get(id)
    if (!n) return
    n.ax = x
    n.ay = y
    for (const l of this.links) if (l.a === n || l.b === n) l.rest = Math.hypot(l.a.ax - l.b.ax, l.a.ay - l.b.ay)
  }

  /** Advance one frame (dt in 60fps frames, clamped by the caller). */
  step(dt = 1) {
    const { nodes, links, forces } = this
    const kA = 0.004 + forces.anchor * 0.022
    const kS = 0.01 + forces.spring * 0.08
    const gap = 6 + forces.repel * 28
    const fx = new Float64Array(nodes.length)
    const fy = new Float64Array(nodes.length)
    const index = new Map(nodes.map((n, i) => [n, i]))

    nodes.forEach((n, i) => {
      fx[i] += (n.ax - n.x) * kA
      fy[i] += (n.ay - n.y) * kA
    })

    for (const l of links) {
      const i = index.get(l.a)!
      const j = index.get(l.b)!
      const dx = l.b.x - l.a.x
      const dy = l.b.y - l.a.y
      const d = Math.max(0.001, Math.hypot(dx, dy))
      const f = (d - l.rest) * kS
      const ux = dx / d
      const uy = dy / d
      fx[i] += ux * f
      fy[i] += uy * f
      fx[j] -= ux * f
      fy[j] -= uy * f
    }

    // Short-range collision: nodes never pile up while one is dragged.
    if (this.dragId) this.collide = 90
    const kC = 0.06 * Math.min(1, this.collide / 30)
    if (this.collide > 0) this.collide = Math.max(0, this.collide - dt)
    if (kC > 0) for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i]
        const b = nodes[j]
        const min = a.r + b.r + gap
        const dx = b.x - a.x
        const dy = b.y - a.y
        const d2 = dx * dx + dy * dy
        if (d2 >= min * min) continue
        const d = Math.max(0.5, Math.sqrt(d2))
        const f = (min - d) * kC
        const ux = d2 > 0 ? dx / d : Math.cos(i + j)
        const uy = d2 > 0 ? dy / d : Math.sin(i + j)
        fx[i] -= ux * f
        fy[i] -= uy * f
        fx[j] += ux * f
        fy[j] += uy * f
      }
    }

    // Cursor field: neighbours part gently around the pointer; the node under
    // it leans in. Falls off to nothing at the field edge.
    const p = this.pointer
    if (p && forces.field > 0 && !this.dragId) {
      const R = this.fieldRadius
      nodes.forEach((n, i) => {
        const dx = n.x - p.x
        const dy = n.y - p.y
        const d = Math.hypot(dx, dy)
        if (d >= R || d < 0.001) return
        if (n.id === this.hoverId) {
          fx[i] -= dx * 0.03 * forces.field
          fy[i] -= dy * 0.03 * forces.field
          return
        }
        const fall = (1 - d / R) ** 2
        const f = fall * 1.6 * forces.field
        fx[i] += (dx / d) * f
        fy[i] += (dy / d) * f
      })
    }

    let energy = 0
    const damp = Math.pow(DAMPING, dt)
    nodes.forEach((n, i) => {
      n.alpha += ((n.leaving ? 0 : 1) - n.alpha) * Math.min(1, 0.12 * dt)
      if (n.id === this.dragId) {
        n.vx = 0
        n.vy = 0
        return
      }
      n.vx = (n.vx + fx[i] * dt) * damp
      n.vy = (n.vy + fy[i] * dt) * damp
      // keep a hard cap so a violent drag never flings the graph apart
      const sp = Math.hypot(n.vx, n.vy)
      if (sp > 40) {
        n.vx *= 40 / sp
        n.vy *= 40 / sp
      }
      n.x += n.vx * dt
      n.y += n.vy * dt
      energy = Math.max(energy, sp, Math.abs((n.leaving ? 0 : 1) - n.alpha) * 10)
    })

    if (nodes.some((n) => n.leaving && n.alpha < 0.02)) {
      this.nodes = nodes.filter((n) => !(n.leaving && n.alpha < 0.02))
      this.byId = new Map(this.nodes.map((n) => [n.id, n]))
      this.links = this.links.filter((l) => this.byId.has(l.a.id) && this.byId.has(l.b.id))
    }
    this.energy = energy
    return energy
  }

  /** True while the simulation still has visible motion left in it. */
  get restless() {
    return this.energy > 0.03 || !!this.dragId
  }
}

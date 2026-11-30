// ─────────────────────────────────────────────────────────────────────────────
// Graph view model + a small deterministic force layout (no d3, no randomness).
// Nodes: notes, folder notes and #tags. Edges: wikilinks, folder membership and
// note→tag. The layout is computed once per filter and cached.
// ─────────────────────────────────────────────────────────────────────────────

import { ALL_LINKS, NOTES, NOTE_LIST, TAG_LIST, notesWithTag } from './notes'
import type { Section } from './notes'

export type GraphTone = Section | 'tag'
export type GraphNodeKind = 'note' | 'folder' | 'tag'
export type GraphEdgeKind = 'link' | 'folder' | 'tag'

export interface GraphNode {
  id: string
  kind: GraphNodeKind
  label: string
  path: string
  tone: GraphTone
  degree: number
  /** Normalised layout position, roughly within [-1, 1] on the major axis. */
  x: number
  y: number
}

export interface GraphEdge {
  id: string
  a: string
  b: string
  kind: GraphEdgeKind
  /** Link direction: 1 = a→b, -1 = b→a, 0 = both ways. */
  dir: 1 | -1 | 0
}

export interface GraphFilter {
  tags: boolean
  /** Folder notes (projects/, blog/) as nodes. */
  folders: boolean
}

export interface GraphModel {
  nodes: GraphNode[]
  edges: GraphEdge[]
  neighbors: ReadonlyMap<string, ReadonlySet<string>>
  /** Half extents of the normalised layout (major axis = x). */
  extent: { x: number; y: number }
}

export const noteNodeId = (id: string) => `n:${id}`
export const tagNodeId = (tag: string) => `t:${tag}`

function buildModel({ tags: includeTags, folders }: GraphFilter): Omit<GraphModel, 'extent'> {
  const nodes: GraphNode[] = NOTE_LIST.filter((n) => folders || n.type !== 'folder').map((n) => ({
    id: noteNodeId(n.id),
    kind: n.type === 'folder' ? 'folder' : 'note',
    label: n.type === 'folder' ? `${n.id}/` : n.id,
    path: n.path,
    tone: n.section,
    degree: 0,
    x: 0,
    y: 0,
  }))

  const edges = new Map<string, GraphEdge>()
  const add = (a: string, b: string, kind: GraphEdgeKind) => {
    if (a === b) return
    const id = a < b ? `${a}|${b}` : `${b}|${a}`
    const prev = edges.get(id)
    if (prev) {
      if (kind === 'folder') prev.kind = 'folder'
      if (prev.a !== a) prev.dir = 0
      return
    }
    edges.set(id, { id, a, b, kind, dir: 1 })
  }

  for (const l of ALL_LINKS) {
    const from = NOTES.get(l.from)
    const to = NOTES.get(l.to)
    if (!from || !to) continue
    if (!folders && (from.type === 'folder' || to.type === 'folder')) continue
    const membership =
      (from.type === 'folder' && to.folder === from.id) || (to.type === 'folder' && from.folder === to.id)
    add(noteNodeId(from.id), noteNodeId(to.id), membership ? 'folder' : 'link')
  }

  if (includeTags) {
    for (const { tag } of TAG_LIST) {
      nodes.push({
        id: tagNodeId(tag),
        kind: 'tag',
        label: `#${tag}`,
        path: `/tags/${tag}`,
        tone: 'tag',
        degree: 0,
        x: 0,
        y: 0,
      })
      for (const n of notesWithTag(tag)) add(noteNodeId(n.id), tagNodeId(tag), 'tag')
    }
  }

  const neighbors = new Map<string, Set<string>>(nodes.map((n) => [n.id, new Set<string>()]))
  for (const e of edges.values()) {
    neighbors.get(e.a)?.add(e.b)
    neighbors.get(e.b)?.add(e.a)
  }
  for (const n of nodes) n.degree = neighbors.get(n.id)?.size ?? 0

  return { nodes, edges: [...edges.values()], neighbors }
}

/** Fruchterman–Reingold with deterministic spiral seeding and linear cooling. */
function layout(model: Omit<GraphModel, 'extent'>): GraphModel['extent'] {
  const { nodes, edges } = model
  const n = nodes.length
  const index = new Map(nodes.map((nd, i) => [nd.id, i]))

  // Seed: breadth-first order from the home note on a golden-angle spiral.
  const order: number[] = []
  const seen = new Set<number>()
  const queue = [0]
  seen.add(0)
  while (queue.length) {
    const i = queue.shift()!
    order.push(i)
    for (const nb of model.neighbors.get(nodes[i].id) ?? []) {
      const j = index.get(nb)!
      if (!seen.has(j)) {
        seen.add(j)
        queue.push(j)
      }
    }
  }
  for (let i = 0; i < n; i++) if (!seen.has(i)) order.push(i)

  const x = new Float64Array(n)
  const y = new Float64Array(n)
  order.forEach((i, k) => {
    const a = k * 2.399963229728653
    const r = 40 * Math.sqrt(k + 0.5)
    x[i] = r * Math.cos(a)
    y[i] = r * Math.sin(a)
  })

  // ForceAtlas2-flavoured forces: repulsion weighted by (deg+1)·(deg+1) pushes
  // hubs apart and gives leaves room; linear springs; degree-weighted gravity.
  const deg = nodes.map((nd) => model.neighbors.get(nd.id)?.size ?? 0)
  const KR = 900
  const KG = 1.4
  const weight: Record<GraphEdgeKind, number> = { folder: 1.3, link: 1.0, tag: 0.9 }
  const pairs = edges.map((e) => [index.get(e.a)!, index.get(e.b)!, weight[e.kind]] as const)
  const dx = new Float64Array(n)
  const dy = new Float64Array(n)
  const ITER = 900
  let t = 60

  for (let it = 0; it < ITER; it++) {
    dx.fill(0)
    dy.fill(0)
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const ex = x[i] - x[j]
        const ey = y[i] - y[j]
        const d = Math.max(1, Math.hypot(ex, ey))
        const f = (KR * (deg[i] + 1) * (deg[j] + 1)) / (d * d)
        dx[i] += ex * f
        dy[i] += ey * f
        dx[j] -= ex * f
        dy[j] -= ey * f
      }
    }
    for (const [a, b, w] of pairs) {
      const ex = x[a] - x[b]
      const ey = y[a] - y[b]
      dx[a] -= ex * w
      dy[a] -= ey * w
      dx[b] += ex * w
      dy[b] += ey * w
    }
    for (let i = 0; i < n; i++) {
      const r = Math.max(1, Math.hypot(x[i], y[i]))
      dx[i] -= (x[i] / r) * KG * (deg[i] + 1)
      dy[i] -= (y[i] / r) * KG * (deg[i] + 1)
      const len = Math.hypot(dx[i], dy[i])
      if (len > 0) {
        const step = Math.min(len, t)
        x[i] += (dx[i] / len) * step
        y[i] += (dy[i] / len) * step
      }
    }
    t = Math.max(0.2, t * 0.993)
  }

  // Centre, then rotate so the principal axis is horizontal (PCA).
  let mx = 0
  let my = 0
  for (let i = 0; i < n; i++) {
    mx += x[i]
    my += y[i]
  }
  mx /= n
  my /= n
  let sxx = 0
  let syy = 0
  let sxy = 0
  for (let i = 0; i < n; i++) {
    const cx = x[i] - mx
    const cy = y[i] - my
    sxx += cx * cx
    syy += cy * cy
    sxy += cx * cy
  }
  const theta = 0.5 * Math.atan2(2 * sxy, sxx - syy)
  const cos = Math.cos(-theta)
  const sin = Math.sin(-theta)
  let maxAbs = 0
  for (let i = 0; i < n; i++) {
    const cx = x[i] - mx
    const cy = y[i] - my
    x[i] = cx * cos - cy * sin
    y[i] = cx * sin + cy * cos
    maxAbs = Math.max(maxAbs, Math.abs(x[i]), Math.abs(y[i]))
  }

  let ex = 0
  let ey = 0
  for (let i = 0; i < n; i++) {
    nodes[i].x = x[i] / (maxAbs || 1)
    nodes[i].y = y[i] / (maxAbs || 1)
    ex = Math.max(ex, Math.abs(nodes[i].x))
    ey = Math.max(ey, Math.abs(nodes[i].y))
  }
  // Keep the home note on the left half for a stable reading order.
  const home = nodes[0]
  if (home && home.x > 0) for (const nd of nodes) nd.x = -nd.x
  return { x: ex || 1, y: ey || 1 }
}

const cache = new Map<string, GraphModel>()

/** The vault graph for a filter (boolean = tags on/off, folders on). Cached. */
export function getGraph(filter: boolean | GraphFilter): GraphModel {
  const f: GraphFilter = typeof filter === 'boolean' ? { tags: filter, folders: true } : filter
  const key = `${f.tags ? 1 : 0}${f.folders ? 1 : 0}`
  const hit = cache.get(key)
  if (hit) return hit
  const model = buildModel(f)
  const extent = layout(model)
  const full: GraphModel = { ...model, extent }
  cache.set(key, full)
  return full
}

/** Visual radius in px for a node, by kind and degree (Obsidian sizes by links). */
export function nodeRadius(node: GraphNode): number {
  if (node.kind === 'tag') return 3.5 + Math.sqrt(node.degree) * 1.3
  if (node.kind === 'folder') return 6 + Math.sqrt(node.degree) * 1.6
  return 5 + Math.sqrt(node.degree) * 2
}

// ─── Pixel placement + label collision ──────────────────────────────────────

export interface PlacedNode extends GraphNode {
  px: number
  py: number
  r: number
  /** Label anchor position and alignment (SVG text-anchor). */
  lx: number
  ly: number
  anchor: 'middle' | 'start' | 'end'
  /** Low-priority label that would still collide: shown only while highlighted. */
  labelHidden: boolean
  /** Which of the 8 label slots won (see labelAt) and how far it was pushed out. */
  slot: number
  shift: number
}

/**
 * Label baseline for slot 0..7 around a node of radius r at (px, py), pushed
 * `shift` px outward — the same geometry placeLabels searches, so a live
 * renderer can redraw a label in its slot at any zoom.
 */
export function labelAt(slot: number, px: number, py: number, r: number, shift = 0) {
  const d = r * 0.72
  const seeds: Array<[number, number, 'middle' | 'start' | 'end', number, number]> = [
    [px, py + r + 4 + ASC, 'middle', 0, 1],
    [px, py - r - 4 - DESC, 'middle', 0, -1],
    [px + r + 6, py + 4, 'start', 1, 0],
    [px - r - 6, py + 4, 'end', -1, 0],
    [px + d + 4, py + d + ASC, 'start', 0.7, 0.7],
    [px - d - 4, py + d + ASC, 'end', -0.7, 0.7],
    [px + d + 4, py - d - DESC, 'start', 0.7, -0.7],
    [px - d - 4, py - d - DESC, 'end', -0.7, -0.7],
  ]
  const [sx, sy, anchor, ux, uy] = seeds[slot] ?? seeds[0]
  return { x: sx + ux * shift, y: sy + uy * shift, anchor }
}

const LABEL_CHAR_W = 7.25 // 12px Geist Mono (0.6em advance) plus a hair of air
/** Minimum horizontal gap between two labels. */
const LABEL_GAP = 6
/** Label box relative to its baseline: 11px above, 3px below. */
const ASC = 11
const DESC = 3

interface Box {
  x1: number
  y1: number
  x2: number
  y2: number
}
/** Real collisions only: a ≤2px sideways graze is not one; stacked lines need 1px of air. */
const collides = (a: Box, b: Box) =>
  Math.min(a.x2, b.x2) - Math.max(a.x1, b.x1) > 2 && Math.min(a.y2, b.y2) - Math.max(a.y1, b.y1) > -1

type Positioned = GraphNode & { px: number; py: number; r: number }

/**
 * Greedy label placement, highest priority first (notes, then folders, then
 * tags). Each label tries 8 positions around its node (below, above, right,
 * left, then the diagonals) and, if those collide, the same positions pushed
 * outward in 6px steps up to 24px. Covering another node costs as much as
 * covering another label; only a tag label that collides everywhere is hidden
 * (it reappears while its node is highlighted).
 */
export function placeLabels(
  placed: Positioned[],
  w: number,
  h: number,
  opts: {
    prefer?: ReadonlyMap<string, number>
    hideNotes?: boolean
    /** A hideable label whose best spot still costs this much is hidden (10 = a real overlap; 3 = merely crowding a node). */
    hideCost?: number
  } = {}
): Map<string, PlacedNode> {
  const hideCost = opts.hideCost ?? 10
  const circles: Box[] = placed.map((p) => ({ x1: p.px - p.r - 2, y1: p.py - p.r - 2, x2: p.px + p.r + 2, y2: p.py + p.r + 2 }))
  // A label that merely touches another node reads as that node's label:
  // prefer positions with clear space around other nodes (soft cost).
  const halos: Box[] = circles.map((c) => ({ x1: c.x1 - 7, y1: c.y1 - 7, x2: c.x2 + 7, y2: c.y2 + 7 }))
  const taken: Box[] = []
  const priority = (p: Positioned) => (p.kind === 'tag' ? 0 : p.kind === 'folder' ? 50 : 100) + p.degree
  const order = placed.map((_, i) => i).sort((a, b) => priority(placed[b]) - priority(placed[a]))
  const out = new Map<string, PlacedNode>()
  const inside = (b: Box) => b.x1 >= 4 && b.x2 <= w - 4 && b.y1 >= 4 && b.y2 <= h - 4

  for (const i of order) {
    const p = placed[i]
    const lw = p.label.length * LABEL_CHAR_W
    const boxAt = (lx: number, ly: number, anchor: PlacedNode['anchor']): Box => {
      const x1 = anchor === 'start' ? lx : anchor === 'end' ? lx - lw : lx - lw / 2
      return { x1, y1: ly - ASC, x2: x1 + lw, y2: ly + DESC }
    }
    const cost = (b: Box) =>
      taken.filter((t) => collides(t, b)).length * 10 +
      circles.filter((c, j) => j !== i && collides(c, b)).length * 10 +
      halos.filter((c, j) => j !== i && collides(c, b)).length * 3 +
      (inside(b) ? 0 : 25)

    const first = labelAt(0, p.px, p.py, p.r)
    let best = { lx: first.x, ly: first.y, anchor: first.anchor, box: boxAt(first.x, first.y, first.anchor), slot: 0, shift: 0 }
    let bestCost = Infinity
    search: for (const shift of [0, 6, 12, 18, 24, 32]) {
      for (let slot = 0; slot < 8; slot++) {
        const at = labelAt(slot, p.px, p.py, p.r, shift)
        const box = boxAt(at.x, at.y, at.anchor)
        // A small penalty per step keeps labels hugging their node when possible.
        const pref = opts.prefer?.get(p.id)
        const k = cost(box) + shift / 12 + (pref !== undefined && pref !== slot ? 1.5 : 0)
        if (k < bestCost) {
          best = { lx: at.x, ly: at.y, anchor: at.anchor, box, slot, shift }
          bestCost = k
          if (k === 0) break search
        }
      }
      if (bestCost < 10) break
    }
    const labelHidden = (p.kind === 'tag' || (!!opts.hideNotes && i !== 0)) && bestCost >= hideCost
    // Labels need a few px of sideways air or two of them read as one word.
    if (!labelHidden) taken.push({ ...best.box, x1: best.box.x1 - LABEL_GAP, x2: best.box.x2 + LABEL_GAP })
    out.set(p.id, { ...p, lx: best.lx, ly: best.ly, anchor: best.anchor, labelHidden, slot: best.slot, shift: best.shift })
  }
  // keep model order for rendering
  return new Map(placed.map((p) => [p.id, out.get(p.id)!]))
}

/**
 * Map the normalised layout into a w×h canvas (portrait canvases rotate it
 * 90°), then place labels (see placeLabels).
 */
export function placeNodes(
  model: GraphModel,
  w: number,
  h: number,
  insetTop = 0,
  insetBottom = 0
): Map<string, PlacedNode> {
  const portrait = h > w * 1.1
  const padX = Math.min(96, Math.max(56, w * 0.13))
  const padY = 44
  const inner = h - insetTop - insetBottom
  const halfW = Math.max(40, w / 2 - padX)
  const halfH = Math.max(40, inner / 2 - padY)
  const cy = insetTop + inner / 2
  const ex = portrait ? model.extent.y : model.extent.x
  const ey = portrait ? model.extent.x : model.extent.y
  let sx = halfW / ex
  let sy = halfH / ey
  const maxStretch = 1.45
  if (sx > sy * maxStretch) sx = sy * maxStretch
  if (sy > sx * maxStretch) sy = sx * maxStretch

  // Small canvases get a radial expansion (r' = r^γ) so the dense core opens up.
  const gamma = Math.min(1, Math.max(0.62, Math.min(w, h) / 800))
  const placed = model.nodes.map((n) => {
    let nx = (portrait ? n.y : n.x) / ex
    let ny = (portrait ? n.x : n.y) / ey
    const rr = Math.hypot(nx, ny)
    if (rr > 0 && gamma < 1) {
      const f = Math.pow(rr, gamma) / rr
      nx *= f
      ny *= f
    }
    return { ...n, px: w / 2 + nx * ex * sx, py: cy + ny * ey * sy, r: nodeRadius(n) }
  })
  // The expansion can push corners past the frame; clamp back inside the padding.
  const clamp = (p: { px: number; py: number }) => {
    p.px = Math.min(w - padX * 0.55, Math.max(padX * 0.55, p.px))
    p.py = Math.min(h - insetBottom - padY * 0.6, Math.max(insetTop + padY * 0.6, p.py))
  }
  placed.forEach(clamp)
  separate(placed, clamp)
  return placeLabels(placed, w, h, { hideCost: labelHideCost(w) })
}

/** Narrow canvases hide a #tag label as soon as it would crowd a node (it shows when lit or zoomed in). */
export const labelHideCost = (w: number) => (w < 600 ? 3 : 10)

/**
 * Deterministic clearance pass: squeezed (phone) layouts can land two dots on
 * top of each other. Push any pair closer than their radii plus a gap apart —
 * the better-connected node moves less — so every dot and its label has air.
 * A no-op on roomy canvases.
 */
function separate(placed: Array<GraphNode & { px: number; py: number; r: number }>, clamp: (p: { px: number; py: number }) => void) {
  const gap = (a: GraphNode, b: GraphNode) => (a.kind === 'tag' && b.kind === 'tag' ? 16 : a.kind === 'tag' || b.kind === 'tag' ? 26 : 22)
  for (let it = 0; it < 80; it++) {
    let moved = false
    for (let i = 0; i < placed.length; i++) {
      for (let j = i + 1; j < placed.length; j++) {
        const a = placed[i]
        const b = placed[j]
        let dx = b.px - a.px
        let dy = b.py - a.py
        let d = Math.hypot(dx, dy)
        const need = a.r + b.r + gap(a, b)
        if (d >= need) continue
        if (d < 0.01) {
          dx = (j % 2 ? 1 : -1) * 0.7
          dy = 0.7
          d = 1
        }
        const push = (need - d) / 2
        const ux = dx / d
        const uy = dy / d
        const wa = (b.degree + 1) / (a.degree + b.degree + 2)
        const wb = 1 - wa
        a.px -= ux * push * 2 * wa
        a.py -= uy * push * 2 * wa
        b.px += ux * push * 2 * wb
        b.py += uy * push * 2 * wb
        clamp(a)
        clamp(b)
        moved = true
      }
    }
    if (!moved) break
  }
}

// ─── Local graph (one note's neighbourhood) ─────────────────────────────────

export interface LocalGraph {
  center: string
  nodes: PlacedNode[]
  edges: GraphEdge[]
  neighbors: ReadonlyMap<string, ReadonlySet<string>>
  /** Notes reached through one of the centre note's tags (depth 2). */
  viaTags: Array<{ id: string; tag: string }>
}

/**
 * Obsidian-style local graph: the note in the middle, its direct links on an
 * inner ring (notes and folders to the left, #tags to the right) and the notes
 * that share one of its tags just beyond that tag. Edges are the paths that
 * explain each node, so nothing crosses the centre.
 */
export function localGraph(noteId: string, w: number, h: number): LocalGraph {
  const model = getGraph(true)
  const byId = new Map(model.nodes.map((n) => [n.id, n]))
  // A note id, or a graph node id ("t:docker") for a tag's neighbourhood.
  const center = noteId.startsWith('t:') || noteId.startsWith('n:') ? noteId : noteNodeId(noteId)
  const near = [...(model.neighbors.get(center) ?? [])]
  const kindRank = { folder: 0, note: 1, tag: 2 } as const
  const ring = near
    .map((id) => byId.get(id)!)
    .filter(Boolean)
    .sort((a, b) => kindRank[a.kind] - kindRank[b.kind] || model.nodes.indexOf(a) - model.nodes.indexOf(b))
  const left = ring.filter((n) => n.kind !== 'tag')
  const right = ring.filter((n) => n.kind === 'tag')
  const seen = new Set([center, ...near])
  const viaTags: Array<{ id: string; tag: string }> = []
  // A hub (the profile links to everything) becomes a wheel: notes and tags
  // alternate all the way round, and depth-2 is dropped — it would be the
  // whole vault again.
  const wheel = ring.length > 9
  if (!wheel) for (const t of right) {
    for (const id of model.neighbors.get(t.id) ?? []) {
      if (seen.has(id) || byId.get(id)?.kind === 'tag') continue
      seen.add(id)
      viaTags.push({ id, tag: t.id })
    }
  }

  const cx = w / 2
  const cy = h / 2
  const r1x = Math.min(w * 0.29, 200)
  const r1y = h * 0.4
  const r2x = Math.min(w * 0.43, 300)
  const r2y = h * 0.42
  const rad = (deg: number) => (deg * Math.PI) / 180
  const spread = (count: number, mid: number, step: number) =>
    Array.from({ length: count }, (_, k) => mid + (k - (count - 1) / 2) * step)
  const pos = new Map<string, { px: number; py: number }>()
  pos.set(center, { px: cx, py: cy })
  if (wheel) {
    const order: GraphNode[] = []
    for (let k = 0; k < Math.max(left.length, right.length); k++) {
      if (left[k]) order.push(left[k])
      if (right[k]) order.push(right[k])
    }
    const rx = Math.min(w * 0.38, 240)
    const ry = h * 0.38
    order.forEach((n, k) => {
      const a = 180 + (k * 360) / order.length
      pos.set(n.id, { px: cx + rx * Math.cos(rad(a)), py: cy + ry * Math.sin(rad(a)) })
    })
  }
  // With no tags on the right (a tag's or a folder's neighbourhood), the
  // ring goes all the way round instead of crowding the left half.
  const full = !wheel && right.length === 0 && left.length > 2
  const leftStep = full ? 360 / left.length : left.length > 1 ? Math.min(46, 160 / (left.length - 1)) : 0
  const leftAngles = full ? left.map((_, k) => 180 + k * leftStep) : spread(left.length, 180, leftStep)
  if (!wheel) leftAngles.forEach((a, k) =>
    pos.set(left[k].id, { px: cx + r1x * Math.cos(rad(a)), py: cy + r1y * Math.sin(rad(a)) })
  )
  const rightStep = right.length > 1 ? Math.min(64, 140 / (right.length - 1)) : 0
  const tagAngle = new Map<string, number>()
  if (!wheel) spread(right.length, 0, rightStep).forEach((a, k) => {
    tagAngle.set(right[k].id, a)
    pos.set(right[k].id, { px: cx + r1x * Math.cos(rad(a)), py: cy + r1y * Math.sin(rad(a)) })
  })
  for (const t of right) {
    const mine = viaTags.filter((v) => v.tag === t.id)
    spread(mine.length, tagAngle.get(t.id) ?? 0, 16).forEach((a, k) =>
      pos.set(mine[k].id, { px: cx + r2x * Math.cos(rad(a)), py: cy + r2y * Math.sin(rad(a)) })
    )
  }

  const ids = [center, ...ring.map((n) => n.id), ...viaTags.map((v) => v.id)]
  const keep = new Set<string>()
  const edgeKey = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`)
  for (const n of ring) keep.add(edgeKey(center, n.id))
  for (const v of viaTags) keep.add(edgeKey(v.id, v.tag))
  // short structural links between neighbours on the same side
  if (!wheel) for (let k = 0; k + 1 < left.length; k++) keep.add(edgeKey(left[k].id, left[k + 1].id))
  const edges = model.edges.filter((e) => keep.has(e.id))
  const neighbors = new Map<string, Set<string>>(ids.map((id) => [id, new Set<string>()]))
  for (const e of edges) {
    neighbors.get(e.a)?.add(e.b)
    neighbors.get(e.b)?.add(e.a)
  }

  const placed = ids.map((id) => {
    const n = byId.get(id)!
    const p = pos.get(id)!
    return { ...n, px: p.px, py: p.py, r: nodeRadius(n) + (id === center ? 3 : 0) }
  })
  // Labels face away from the centre; in a crowded wheel a note label that
  // still collides waits for hover too (the centre's own label never hides).
  const prefer = new Map<string, number>()
  for (const p of placed) {
    if (p.id === center) continue
    const a = Math.atan2(p.py - cy, p.px - cx)
    const c = Math.cos(a)
    prefer.set(p.id, c > 0.45 ? 2 : c < -0.45 ? 3 : Math.sin(a) > 0 ? 0 : 1)
  }
  const labelled = placeLabels(placed, w, h, { prefer, hideNotes: wheel })
  return { center, nodes: ids.map((id) => labelled.get(id)!), edges, neighbors, viaTags }
}

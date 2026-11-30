import { useMemo, useRef, useState } from 'react'
import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react'
import { Link } from 'react-router-dom'
import { PROJECT_NOTES } from '../../vault/notes'
import { useInView } from '../useInView'
import { MOBILE_MQ, useMediaQuery } from '../../hooks/useMediaQuery'
import '../graph/GraphCanvas.css'
import '../charts/charts.css'
import './ProjectCanvas.css'
import ProjectSource from '../../components/Workspace/Editor/ProjectSource'

/**
 * Obsidian Canvas for projects/: one card per project and, beside them, the
 * tech_stack groups each project names, joined by arrows (the same
 * project → tech_stack#group wikilinks the vault already has). Positions are
 * computed, not random; the board pans by drag (mouse) or scroll (touch).
 */

const CARD_H = 140
const CARD_GAP = 28
const GROUP_W = 200
const GROUP_H = 60
const PAD = 28

interface GroupNode {
  group: string
  tools: string[]
  projects: string[]
}

/** Phones get narrower cards and a shorter gap so the group column peeks in. */
function buildBoard(phone: boolean) {
  const CARD_W = phone ? 236 : 264
  const COL_GAP = phone ? 56 : 96
  const groups: GroupNode[] = []
  for (const p of PROJECT_NOTES) {
    for (const s of p.stack) {
      let g = groups.find((x) => x.group === s.group)
      if (!g) {
        g = { group: s.group, tools: [], projects: [] }
        groups.push(g)
      }
      if (!g.tools.includes(s.name)) g.tools.push(s.name)
      if (!g.projects.includes(p.id)) g.projects.push(p.id)
    }
  }
  const cardsH = PROJECT_NOTES.length * CARD_H + (PROJECT_NOTES.length - 1) * CARD_GAP
  const groupStep = groups.length > 1 ? (cardsH - GROUP_H) / (groups.length - 1) : 0
  const cards = PROJECT_NOTES.map((p, i) => ({ note: p, x: PAD, y: PAD + i * (CARD_H + CARD_GAP) }))
  const gx = PAD + CARD_W + COL_GAP
  const nodes = groups.map((g, i) => ({ ...g, x: gx, y: PAD + (groups.length > 1 ? i * groupStep : (cardsH - GROUP_H) / 2) }))
  const edges = cards.flatMap((c) =>
    nodes
      .filter((n) => n.projects.includes(c.note.id))
      .map((n) => ({ from: c.note.id, to: n.group, x1: c.x + CARD_W, y1: c.y + CARD_H / 2, x2: n.x, y2: n.y + GROUP_H / 2 }))
  )
  return { cards, nodes, edges, cardW: CARD_W, w: gx + GROUP_W + PAD, h: PAD * 2 + cardsH }
}

export default function ProjectCanvas() {
  const phone = useMediaQuery(MOBILE_MQ)
  const BOARD = useMemo(() => buildBoard(phone), [phone])
  const scrollRef = useRef<HTMLDivElement>(null)
  const inView = useInView(scrollRef)
  const [active, setActive] = useState<string | null>(null)
  const drag = useRef<{ x: number; y: number; sl: number; st: number; id: number } | null>(null)

  const onDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return
    if ((e.target as HTMLElement).closest('a, button')) return
    const el = scrollRef.current
    if (!el) return
    drag.current = { x: e.clientX, y: e.clientY, sl: el.scrollLeft, st: el.scrollTop, id: e.pointerId }
    el.setPointerCapture(e.pointerId)
    el.classList.add('is-panning')
  }
  const onMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current
    const el = scrollRef.current
    if (!d || !el || d.id !== e.pointerId) return
    el.scrollLeft = d.sl - (e.clientX - d.x)
    el.scrollTop = d.st - (e.clientY - d.y)
  }
  const onUp = () => {
    drag.current = null
    scrollRef.current?.classList.remove('is-panning')
  }

  const lit = (from: string, to: string) => !active || active === from || active === `g:${to}`
  const cardLit = (id: string) => !active || active === id || BOARD.edges.some((e) => e.from === id && active === `g:${e.to}`)
  const groupLit = (g: string) => !active || active === `g:${g}` || BOARD.edges.some((e) => e.to === g && active === e.from)

  return (
    <div
      className={`pcanvas${inView ? ' is-in' : ''}`}
      ref={scrollRef}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      role="region"
      aria-label="Projects canvas: each project and the stack groups it names"
      tabIndex={0}
    >
      <div className="pc-board" style={{ width: BOARD.w, height: BOARD.h }}>
        <svg className="pc-edges" width={BOARD.w} height={BOARD.h} aria-hidden="true">
          <defs>
            <marker id="pc-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M 0 1 L 9 5 L 0 9 z" className="pc-arrowhead" />
            </marker>
            <marker id="pc-arrow-on" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M 0 1 L 9 5 L 0 9 z" className="pc-arrowhead pc-arrowhead--on" />
            </marker>
          </defs>
          {BOARD.edges.map((e, i) => {
            const c = (e.x2 - e.x1) * 0.5
            const on = !!active && lit(e.from, e.to)
            return (
              <path
                key={`${e.from}-${e.to}`}
                d={`M ${e.x1} ${e.y1} C ${e.x1 + c} ${e.y1}, ${e.x2 - c} ${e.y2}, ${e.x2 - 2} ${e.y2}`}
                className={`pc-edge${on ? ' is-on' : ''}${active && !on ? ' is-dim' : ''}`}
                markerEnd={`url(#${on ? 'pc-arrow-on' : 'pc-arrow'})`}
                pathLength={1}
                style={{ '--i': i } as CSSProperties}
              />
            )
          })}
        </svg>

        {BOARD.cards.map((c, i) => (
          <article
            key={c.note.id}
            id={c.note.id}
            className={`pc-card tone-project${cardLit(c.note.id) ? '' : ' is-dim'}`}
            style={{ left: c.x, top: c.y, width: BOARD.cardW, height: CARD_H, '--i': i } as CSSProperties}
            onMouseEnter={() => setActive(c.note.id)}
            onMouseLeave={() => setActive(null)}
            onFocus={() => setActive(c.note.id)}
            onBlur={() => setActive(null)}
          >
            <div className="pc-card-meta">
              <span>{c.note.file}</span>
              <span>{c.note.project.status}</span>
            </div>
            <h3 className="pc-card-title">
              <Link to={c.note.path} className="pc-card-link">
                {c.note.h1}
              </Link>
            </h3>
            <p className="pc-card-desc">{c.note.description}</p>
            <p className="pc-card-src">
              <ProjectSource meta={c.note.project.meta} compact />
            </p>
          </article>
        ))}

        {BOARD.nodes.map((n, i) => (
          <Link
            key={n.group}
            to={`/stack#${n.group}`}
            className={`pc-group tone-stack${groupLit(n.group) ? '' : ' is-dim'}`}
            style={{ left: n.x, top: n.y, width: GROUP_W, height: GROUP_H, '--i': i } as CSSProperties}
            onMouseEnter={() => setActive(`g:${n.group}`)}
            onMouseLeave={() => setActive(null)}
            onFocus={() => setActive(`g:${n.group}`)}
            onBlur={() => setActive(null)}
          >
            <span className="pc-group-path">
              tech_stack <span aria-hidden="true">›</span> {n.group}
            </span>
            <span className="pc-group-tools">{n.tools.join(', ')}</span>
          </Link>
        ))}
      </div>
    </div>
  )
}

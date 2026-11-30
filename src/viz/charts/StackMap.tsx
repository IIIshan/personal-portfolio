import { useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { GROUP_COVERAGE, TOOL_REFS } from '../../vault/vizData'
import { NOTE_LIST, TOOLS } from '../../vault/notes'
import type { Note } from '../../vault/notes'
import { plural } from '../../vault/slug'
import { useElementSize } from '../../hooks/useElementSize'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import { useInView } from '../useInView'
import '../graph/GraphCanvas.css'
import './charts.css'

/**
 * Where the stack shows up: the tools another note references (by #tag or a
 * Stack › Tool wikilink) on the left, those notes on the right, one curve per
 * reference in the note's section hue. (The full list, by group, is the
 * table below it.)
 */
const refs = TOOL_REFS.filter((r) => r.notes.length > 0)
/** Referencing notes in vault order (profile, projects, posts). */
const notes: Note[] = (() => {
  const seen = new Map<string, Note>()
  for (const r of refs) for (const n of r.notes) seen.set(n.id, n)
  return NOTE_LIST.filter((n) => seen.has(n.id))
})()

export default function StackMap() {
  const rootRef = useRef<HTMLElement>(null)
  const midRef = useRef<HTMLDivElement>(null)
  const mid = useElementSize(midRef)
  const inView = useInView(rootRef)
  const coarse = useMediaQuery('(pointer: coarse)')
  const [active, setActive] = useState<string | null>(null)
  const referenced = refs.length
  const groupsHit = GROUP_COVERAGE.filter((g) => g.referenced > 0).length

  const rows = Math.max(refs.length, notes.length)
  const rowH = coarse ? 44 : 36
  const leftY = (i: number) => (rows - refs.length) * (rowH / 2) + i * rowH + rowH / 2
  const rightY = (i: number) => (rows - notes.length) * (rowH / 2) + i * rowH + rowH / 2
  const noteIndex = new Map(notes.map((n, i) => [n.id, i]))

  const isLit = (tool: string, note: string) => !active || active === `t:${tool}` || active === `n:${note}`
  const toolLit = (tool: string) =>
    !active || active === `t:${tool}` || refs.some((r) => r.tool.name === tool && r.notes.some((n) => active === `n:${n.id}`))
  const noteLit = (id: string) =>
    !active || active === `n:${id}` || refs.some((r) => active === `t:${r.tool.name}` && r.notes.some((n) => n.id === id))

  let k = 0
  return (
    <figure className={`viz stack-map${inView ? ' is-in' : ''}`} ref={rootRef} aria-labelledby="stack-map-title">
      <figcaption className="viz-head">
        <span className="viz-title" id="stack-map-title">
          Where the stack shows up
        </span>
        <span className="viz-sub">
          {referenced} of {TOOLS.length} tools ({groupsHit} of {GROUP_COVERAGE.length} groups) are referenced by another note
        </span>
      </figcaption>

      <div className="sm-grid" style={{ '--rows': rows, '--row': `${rowH}px` } as CSSProperties}>
        <ul className="sm-col sm-col--tools" style={{ paddingTop: (rows - refs.length) * (rowH / 2) }}>
          {refs.map((r) => (
            <li key={r.tool.name}>
              <Link
                to={`/tags/${r.tool.tag}`}
                className={`sm-item${toolLit(r.tool.name) ? '' : ' is-dim'}`}
                onMouseEnter={() => setActive(`t:${r.tool.name}`)}
                onMouseLeave={() => setActive(null)}
                onFocus={() => setActive(`t:${r.tool.name}`)}
                onBlur={() => setActive(null)}
              >
                <span className="sm-name">{r.tool.name}</span>
                <span className="sm-meta">
                  {r.tool.group}
                  <span className="visually-hidden">
                    , referenced by {r.notes.map((n) => n.file).join(', ')}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>

        <div className="sm-mid" ref={midRef} aria-hidden="true">
          {mid && (
            <svg width={mid.w} height={rows * rowH} viewBox={`0 0 ${mid.w} ${rows * rowH}`}>
              {refs.map((r, i) =>
                r.notes.map((n) => {
                  const j = noteIndex.get(n.id) ?? 0
                  const y1 = leftY(i)
                  const y2 = rightY(j)
                  const c = mid.w * 0.5
                  const lit = isLit(r.tool.name, n.id)
                  const d = `M 4 ${y1} C ${c} ${y1}, ${mid.w - c} ${y2}, ${mid.w - 4} ${y2}`
                  return (
                    <path
                      key={`${r.tool.name}-${n.id}`}
                      d={d}
                      pathLength={1}
                      className={`sm-link g-tone-${n.section}${lit ? (active ? ' is-on' : '') : ' is-dim'}`}
                      style={{ '--i': k++ } as CSSProperties}
                    />
                  )
                })
              )}
              {refs.map((r, i) => (
                <circle key={r.tool.name} className="sm-end g-tone-stack" cx={4} cy={leftY(i)} r={4} />
              ))}
              {notes.map((n, j) => (
                <circle key={n.id} className={`sm-end g-tone-${n.section}`} cx={mid.w - 4} cy={rightY(j)} r={4} />
              ))}
            </svg>
          )}
        </div>

        <ul className="sm-col sm-col--notes" style={{ paddingTop: (rows - notes.length) * (rowH / 2) }}>
          {notes.map((n) => {
            const count = refs.filter((r) => r.notes.some((x) => x.id === n.id)).length
            return (
              <li key={n.id}>
                <Link
                  to={n.path}
                  className={`sm-item${noteLit(n.id) ? '' : ' is-dim'}`}
                  onMouseEnter={() => setActive(`n:${n.id}`)}
                  onMouseLeave={() => setActive(null)}
                  onFocus={() => setActive(`n:${n.id}`)}
                  onBlur={() => setActive(null)}
                >
                  <span className="sm-name">{n.id}</span>
                  <span className="sm-meta">{plural(count, 'tool')}</span>
                </Link>
              </li>
            )
          })}
        </ul>
      </div>

    </figure>
  )
}

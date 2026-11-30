import { useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { useNavigate } from 'react-router-dom'
import { POST_DATES, ROLE_SPANS } from '../../vault/vizData'
import { BLOG_FOLDER, workHeadingId } from '../../vault/notes'
import { WORK } from '../../data/content'
import { useElementSize } from '../../hooks/useElementSize'
import { useShell } from '../../shell/ShellContext'
import { useInView } from '../useInView'
import '../graph/GraphCanvas.css'
import './charts.css'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** "2025-12-01" → 2025.917 (fraction of the year). */
function yearOf(date: string): number {
  const [y, m, d] = date.split('-').map(Number)
  return y + ((m - 1) + (d - 1) / 31) / 12
}

/**
 * Roles (as authored: years only, so bars run tick to tick) and posts (exact
 * dates) on one year axis that ends today. "PRESENT" is drawn open-ended.
 */
export default function Timeline() {
  const navigate = useNavigate()
  const { scrollToId } = useShell()
  const ref = useRef<HTMLElement>(null)
  const plotRef = useRef<HTMLDivElement>(null)
  const size = useElementSize(plotRef)
  const inView = useInView(ref)
  const [tip, setTip] = useState<{ x: number; y: number; title: string; meta: string; below?: boolean } | null>(null)
  if (ROLE_SPANS.length === 0) return null

  const now = new Date()
  const nowY = now.getFullYear() + (now.getMonth() + now.getDate() / 31) / 12
  const y0 = Math.min(...ROLE_SPANS.map((r) => r.start), ...POST_DATES.map((p) => Math.floor(yearOf(p.date))))
  const y1 = Math.max(nowY, ...POST_DATES.map((p) => yearOf(p.date)))
  const years = Array.from({ length: Math.floor(y1) - y0 + 1 }, (_, i) => y0 + i)

  const w = size?.w ?? 0
  const padL = 4
  const padR = 18
  const x = (y: number) => padL + ((y - y0) / (y1 - y0)) * (w - padL - padR)
  // 44px lanes: every role is a full-size tap target (label on top, bar under it).
  const laneH = 44
  const barY = (i: number) => i * laneH + 25
  const roles = [...ROLE_SPANS].sort((a, b) => a.start - b.start)
  const postsY = roles.length * laneH + 24
  const axisY = postsY + 26
  const height = axisY + 22

  // Posts closer than 12px form a cluster drawn side by side (exact dates
  // live in the tooltip and the label); a cluster opens the blog folder.
  const clusters: Array<{ posts: typeof POST_DATES; cx: number }> = []
  for (const p of POST_DATES) {
    const px = x(yearOf(p.date))
    const last = clusters[clusters.length - 1]
    if (last && Math.abs(px - x(yearOf(last.posts[last.posts.length - 1].date))) < 12) last.posts.push(p)
    else clusters.push({ posts: [p], cx: px })
  }
  for (const c of clusters) c.cx = c.posts.reduce((n, p) => n + x(yearOf(p.date)), 0) / c.posts.length
  const placed = clusters.flatMap((c) =>
    c.posts.map((p, i) => ({ cx: c.cx + (i - (c.posts.length - 1) / 2) * 12, cy: postsY, p }))
  )
  const fmt = (date: string) => {
    const [y, m, d] = date.split('-').map(Number)
    return `${d} ${MONTHS[m - 1]} ${y}`
  }
  const firstX = placed.length ? placed[0].cx : 0

  return (
    <figure ref={ref} className={`viz role-timeline${inView ? ' is-in' : ''}`} aria-labelledby="timeline-title">
      <figcaption className="viz-head">
        <span className="viz-title" id="timeline-title">
          Timeline
        </span>
        <span className="viz-sub">
          {roles.length} roles · {POST_DATES.length} posts · {y0} to today
        </span>
      </figcaption>
      <div className="tlv-plot" ref={plotRef} style={{ height }} onMouseLeave={() => setTip(null)}>
        {w > 0 && (
          <svg width={w} height={height} viewBox={`0 0 ${w} ${height}`} aria-hidden="true">
            {years.map((y) => (
              <line key={y} className="tlv-grid" x1={x(y)} x2={x(y)} y1={0} y2={axisY} />
            ))}
            <line className="tlv-axis" x1={padL} x2={w - padR} y1={axisY} y2={axisY} />
            {years.map((y) => (
              <text key={y} className="tlv-tick" x={x(y)} y={axisY + 16} textAnchor={y === y0 ? 'start' : 'middle'}>
                {y}
              </text>
            ))}
            <line className="tlv-now" x1={x(nowY)} x2={x(nowY)} y1={0} y2={axisY} />
            {roles.map((r, i) => {
              const xa = x(r.start)
              const xb = x(r.end ?? nowY)
              const y = barY(i)
              return (
                <g key={r.role + r.company} className="tlv-role" style={{ '--i': i } as CSSProperties}>
                  <rect className="tlv-bar g-tone-profile" x={xa} y={y} width={Math.max(4, xb - xa)} height={8} rx={4} />
                  {r.end === null && <circle className="tlv-open g-tone-profile" cx={xb} cy={y + 4} r={4} />}
                </g>
              )
            })}
            {placed.map(({ cx, cy, p }, i) => (
              <circle key={p.note.id} className="tlv-post g-tone-blog" cx={cx} cy={cy} r={5} style={{ '--i': i } as CSSProperties} />
            ))}
          </svg>
        )}
        {w > 0 &&
          roles.map((r, i) => {
            const xa = x(r.start)
            const xb = x(r.end ?? nowY)
            const entry = WORK.find((e) => e.role === r.role && e.company === r.company)
            // Mono label (13px ≈ 7.8px/char): slide it left to fit rather than
            // truncate, and stop 8px short of the "today" line it would cross.
            const lw = Math.ceil((r.role.length + r.company.length + 3) * 7.9) + 8
            const limit = Math.min(w, x(nowY) - 8)
            const slide = Math.max(-xa, Math.min(0, limit - xa - lw))
            // The first lane's tip opens below its bar (above it is the chart header).
            const tipAt = i === 0 ? { x: (xa + xb) / 2, y: barY(i) + 12, below: true } : { x: (xa + xb) / 2, y: i * laneH }
            return (
              <button
                key={r.role + r.company}
                type="button"
                className="tlv-hit tlv-hit--role"
                style={{ left: xa, width: Math.max(24, xb - xa), top: i * laneH }}
                aria-label={`${r.role}, ${r.company}, ${r.period}. Jump to work experience.`}
                onMouseEnter={() => setTip({ ...tipAt, title: `${r.role} · ${r.company}`, meta: r.period })}
                onFocus={() => setTip({ ...tipAt, title: `${r.role} · ${r.company}`, meta: r.period })}
                onBlur={() => setTip(null)}
                onClick={() => entry && scrollToId(workHeadingId(entry))}
              >
                <span className="tlv-label" style={{ left: slide, maxWidth: limit - xa - slide }}>
                  {r.role} <span className="tlv-label-meta">· {r.company}</span>
                </span>
              </button>
            )
          })}
        {w > 0 &&
          clusters.map((c) => {
            const title = c.posts.map((p) => p.note.title).join(' · ')
            const meta = c.posts.map((p) => fmt(p.date)).join(' · ')
            const single = c.posts.length === 1 ? c.posts[0] : null
            const width = Math.max(44, 28 + (c.posts.length - 1) * 12)
            return (
              <button
                key={c.posts[0].note.id}
                type="button"
                className="tlv-hit tlv-hit--post"
                style={{ left: c.cx - width / 2, top: postsY - 22, width }}
                aria-label={
                  single
                    ? `${single.note.title}, posted ${fmt(single.date)}`
                    : `${c.posts.length} posts: ${c.posts.map((p) => `${p.note.title}, ${fmt(p.date)}`).join('; ')}. Open the blog folder.`
                }
                onMouseEnter={() => setTip({ x: c.cx, y: postsY - 8, title, meta })}
                onFocus={() => setTip({ x: c.cx, y: postsY - 8, title, meta })}
                onBlur={() => setTip(null)}
                onClick={() => navigate(single ? single.note.path : BLOG_FOLDER.path)}
              />
            )
          })}
        {w > 0 && placed.length > 0 && (
          <span className="tlv-posts-label" style={{ right: Math.max(0, w - firstX + 12), top: postsY - 9 }} aria-hidden="true">
            {placed.length === 1 ? '1 post' : `${placed.length} posts`}
          </span>
        )}
        {tip && (
          <div
            className={`viz-tip${tip.below ? ' viz-tip--below' : ''}`}
            style={{ left: Math.min(Math.max(tip.x, 90), w - 90), top: Math.max(tip.y, 4) }}
            aria-hidden="true"
          >
            <span className="viz-tip-value">{tip.meta}</span>
            <span className="viz-tip-label">{tip.title}</span>
          </div>
        )}
      </div>
      <ul className="viz-legend" aria-label="Legend">
        <li>
          <span className="vl-key vl-key--bar g-tone-profile" aria-hidden="true" />
          role
        </li>
        <li>
          <span className="vl-key vl-key--dot g-tone-blog" aria-hidden="true" />
          post
        </li>
        <li>
          <span className="vl-key vl-key--now" aria-hidden="true" />
          today
        </li>
      </ul>
    </figure>
  )
}

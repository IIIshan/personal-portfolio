import { useRef } from 'react'
import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { POST_STATS } from '../../vault/vizData'
import type { PostStats as Stats } from '../../vault/vizData'
import { formatNumber } from '../../vault/slug'
import { useInView } from '../useInView'
import PostAnatomy from './PostAnatomy'
import '../graph/GraphCanvas.css'
import './charts.css'

interface Metric {
  key: string
  label: string
  /** Column label. */
  short: string
  value: (s: Stats) => number
  text: (s: Stats) => string
}

const METRICS: Metric[] = [
  { key: 'words', label: 'Words', short: 'words', value: (s) => s.words, text: (s) => formatNumber(s.words) },
  { key: 'read', label: 'Reading time', short: 'read', value: (s) => s.readingMinutes, text: (s) => s.readingTime },
  { key: 'headings', label: 'Headings', short: 'headings', value: (s) => s.headings, text: (s) => String(s.headings) },
  { key: 'code', label: 'Code blocks', short: 'code', value: (s) => s.codeBlocks, text: (s) => String(s.codeBlocks) },
]

/**
 * The writing folder at a glance: one compact table (each column on its own
 * scale, since the units differ) and each post's shape as a strip.
 */
export default function PostStats() {
  const ref = useRef<HTMLElement>(null)
  const inView = useInView(ref)
  if (POST_STATS.length === 0) return null
  const maxWords = Math.max(...POST_STATS.map((s) => s.words))

  return (
    <figure ref={ref} className={`viz post-stats${inView ? ' is-in' : ''}`} aria-labelledby="post-stats-title">
      <figcaption className="viz-head">
        <span className="viz-title" id="post-stats-title">
          The posts, measured
        </span>
        <span className="viz-sub">From each note's text + frontmatter.</span>
      </figcaption>
      <div className="ps-table" role="table" aria-labelledby="post-stats-title">
        <div className="ps-tr ps-tr--head" role="row">
          <span className="ps-th ps-th--post" role="columnheader">
            post
          </span>
          {METRICS.map((m) => (
            <span key={m.key} className="ps-th" role="columnheader">
              {m.short}
            </span>
          ))}
        </div>
        {POST_STATS.map((s, si) => (
          <div className="ps-tr" role="row" key={s.note.id}>
            <span className="ps-post" role="rowheader">
              <Link to={s.note.path} className="ps-post-link">
                {s.note.id}
              </Link>
            </span>
            {METRICS.map((m, mi) => {
              const max = Math.max(...POST_STATS.map(m.value), 1)
              return (
                <span key={m.key} className="ps-td" role="cell" aria-label={`${m.label}: ${m.text(s)}`}>
                  <span className="ps-value" aria-hidden="true">
                    {m.text(s)}
                  </span>
                  <span className="ps-track" aria-hidden="true">
                    <span
                      className="ps-bar"
                      style={{ '--w': m.value(s) / max, '--i': si * METRICS.length + mi } as CSSProperties}
                    />
                  </span>
                </span>
              )
            })}
          </div>
        ))}
      </div>
      <div className="ps-shapes">
        <h3 className="ps-label">Shape of each post</h3>
        {POST_STATS.map((s) => (
          <div className="ps-shape" key={s.note.id}>
            <Link to={s.note.path} className="ps-shape-name">
              {s.note.file}
            </Link>
            <PostAnatomy note={s.note} compact widthFraction={s.words / maxWords} />
          </div>
        ))}
        <ul className="viz-legend" aria-label="Legend">
          <li>
            <span className="vl-key vl-key--prose" aria-hidden="true" />
            prose
          </li>
          <li>
            <span className="vl-key vl-key--code" aria-hidden="true" />
            code
          </li>
          <li>
            <span className="vl-key vl-key--callout" aria-hidden="true" />
            callout
          </li>
          {POST_STATS.some((s) => s.figures > 0) && (
            <li>
              <span className="vl-key vl-key--figure" aria-hidden="true" />
              figure
            </li>
          )}
          <li className="vl-aside">block = section · length = words</li>
        </ul>
      </div>
    </figure>
  )
}

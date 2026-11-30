import { useMemo, useRef } from 'react'
import type { CSSProperties } from 'react'
import type { Note } from '../../vault/notes'
import { postAnatomy } from '../../vault/vizData'
import { formatNumber, plural } from '../../vault/slug'
import { useShell } from '../../shell/ShellContext'
import { useInView } from '../useInView'
import { useElementSize } from '../../hooks/useElementSize'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import { Icon } from '../../components/icons'
import '../graph/GraphCanvas.css'
import './charts.css'

type PostNote = Extract<Note, { type: 'post' }>

/**
 * The shape of a post: one block per h2 section, as wide as its word count,
 * each split into its prose, code and callout runs in reading order. In a
 * note it is also a minimap — a section jumps to its heading.
 */
export default function PostAnatomy({
  note,
  compact = false,
  widthFraction = 1,
}: {
  note: PostNote
  compact?: boolean
  /** Strip length relative to the container (compare posts on one scale). */
  widthFraction?: number
}) {
  const sections = useMemo(() => postAnatomy(note), [note])
  const { scrollToId, showInfo } = useShell()
  // Touch: the strip is a picture; the outline sheet does the navigating.
  const coarse = useMediaQuery('(pointer: coarse)')
  const asPicture = compact || coarse
  const ref = useRef<HTMLElement>(null)
  const inView = useInView(ref)
  const stripRef = useRef<HTMLDivElement>(null)
  const strip = useElementSize(stripRef)
  const totalGrow = sections.reduce((n, s) => n + Math.max(s.words, 8), 0)
  const hasFigs = sections.some((s) => s.blocks.some((b) => b.kind === 'figure'))
  const code = sections.reduce((n, s) => n + s.code, 0)
  const figs = sections.reduce((n, s) => n + s.blocks.filter((b) => b.kind === 'figure').length, 0)
  const numbered = sections.filter((s) => s.id).length
  const summary = `${formatNumber(note.words)} words in ${plural(numbered, 'section')}, ${plural(code, 'code block')}${
    figs ? `, ${plural(figs, 'figure')}` : ''
  }.`

  return (
    <figure
      ref={ref}
      className={`viz post-anatomy${compact ? ' post-anatomy--compact' : ''}${inView ? ' is-in' : ''}`}
      aria-label={compact ? `${note.file}: ${summary}` : undefined}
      aria-labelledby={compact ? undefined : `pa-title-${note.id}`}
    >
      {!compact && (
        <figcaption className="viz-head">
          <span className="viz-title" id={`pa-title-${note.id}`}>
            Shape of this post
          </span>
          <span className="viz-sub">{summary}</span>
        </figcaption>
      )}
      <div
        ref={stripRef}
        className={`pa-strip${hasFigs ? ' pa-strip--figs' : ''}`}
        aria-hidden={asPicture || undefined}
        style={widthFraction < 1 ? { width: `${Math.max(8, widthFraction * 100)}%` } : undefined}
      >
        {sections.map((s, i) => {
          const tip = `${s.title} · ${formatNumber(s.words)} words${s.code ? ` · ${plural(s.code, 'code block')}` : ''}`
          const body = (
            <>
              <span className="pa-runs">
                {s.blocks.map((b, j) => (
                  <span
                    key={j}
                    className={`pa-run pa-run--${b.kind}`}
                    style={b.kind === 'figure' ? undefined : { flexGrow: Math.max(b.words, 3) }}
                  />
                ))}
              </span>
              <span className="pa-num" aria-hidden="true">
                {/* a number only where it fits under its section */}
                {s.number && strip && (Math.max(s.words, 8) / totalGrow) * strip.w >= 8 * s.number.length + 6 ? s.number : ''}
              </span>
            </>
          )
          const style = { flexGrow: Math.max(s.words, 8), '--i': i } as CSSProperties
          const align = i < sections.length / 3 ? 'start' : i >= (sections.length * 2) / 3 ? 'end' : undefined
          if (asPicture || !s.id)
            return (
              <span key={i} className="pa-sec" style={style} data-vtip={asPicture ? undefined : tip} data-vtip-align={align}>
                {body}
              </span>
            )
          return (
            <button
              key={i}
              type="button"
              className="pa-sec pa-sec--jump"
              style={style}
              data-vtip={tip}
              data-vtip-align={align}
              aria-label={`Jump to ${s.title} (${formatNumber(s.words)} words${s.code ? `, ${plural(s.code, 'code block')}` : ''})`}
              onClick={() => s.id && scrollToId(s.id)}
            >
              {body}
            </button>
          )
        })}
      </div>
      {!compact && (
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
          {figs > 0 && (
            <li>
              <span className="vl-key vl-key--figure" aria-hidden="true" />
              figure
            </li>
          )}
          {coarse && (
            <li className="pa-outline-item">
              <button type="button" className="pa-outline" onClick={showInfo}>
                <Icon name="list" size={16} />
                Outline
              </button>
            </li>
          )}
        </ul>
      )}
    </figure>
  )
}

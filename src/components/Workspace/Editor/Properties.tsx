import { Fragment, useId } from 'react'
import { usePersistentState } from '../../../hooks/usePersistentState'
import { Icon } from '../../icons'
import type { IconName } from '../../icons'
import { Link } from 'react-router-dom'
import { ContactChips } from '../../Contact/Contact'
import { CONTACTS } from '../../../vault/contact'
import WikiLink from './WikiLink'
import { TagRow } from './TagPill'
import './Properties.css'

export type PropValue =
  | { kind: 'text'; text: string; dateTime?: string }
  | { kind: 'number'; value: number }
  | { kind: 'tags'; tags: string[] }
  | { kind: 'wiki'; links: Array<{ to: string; anchor?: string; label?: string }> }
  | { kind: 'contact' }

export interface PropRow {
  key: string
  value: PropValue
  /** Shown on phones before "+N more" (otherwise the first two rows are). */
  pin?: boolean
  /** Overrides the Obsidian type icon (e.g. the GitHub mark for a project's source). */
  icon?: IconName
}

export const text = (t: string, dateTime?: string): PropValue => ({ kind: 'text', text: t, dateTime })
export const num = (value: number): PropValue => ({ kind: 'number', value })
export const tags = (t: string[]): PropValue => ({ kind: 'tags', tags: t })
export const wiki = (...links: Array<{ to: string; anchor?: string; label?: string }>): PropValue => ({ kind: 'wiki', links })
export const contact = (): PropValue => ({ kind: 'contact' })

/** Obsidian's property-type icon for a row. */
function typeIcon(row: PropRow): IconName {
  if (row.icon) return row.icon
  if (row.key === 'up') return 'prop-up'
  if (row.key === 'status' || row.key === 'version') return 'prop-status'
  switch (row.value.kind) {
    case 'text':
      return row.value.dateTime ? 'prop-date' : 'prop-text'
    case 'number':
      return 'prop-number'
    case 'tags':
      return 'prop-tags'
    case 'wiki':
      return 'prop-link'
    case 'contact':
      return 'prop-contact'
  }
}

function Value({ value, source }: { value: PropValue; source: boolean }) {
  switch (value.kind) {
    case 'text': {
      const inner = value.dateTime ? <time dateTime={value.dateTime}>{value.text}</time> : value.text
      if (!source) return <span className="prop-str">{inner}</span>
      return (
        <span className="prop-str">
          <span className="prop-q" aria-hidden="true">"</span>
          {inner}
          <span className="prop-q" aria-hidden="true">"</span>
        </span>
      )
    }
    case 'number':
      return <span className="prop-num">{value.value}</span>
    case 'tags':
      if (source)
        return (
          <YamlList>
            {value.tags.map((t) => (
              <Link key={t} to={`/tags/${t}`} className="prop-yaml-link">
                {t}
              </Link>
            ))}
          </YamlList>
        )
      return <TagRow tags={value.tags} />
    case 'wiki':
      return (
        <span className="prop-list">
          {value.links.map((l) => (
            <WikiLink key={`${l.to}#${l.anchor ?? ''}`} to={l.to} anchor={l.anchor} label={l.label} />
          ))}
        </span>
      )
    case 'contact':
      if (source)
        return (
          <YamlList>
            {CONTACTS.map((c) => (
              <a
                key={c.url}
                href={c.url}
                className="prop-yaml-link"
                {...(c.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
              >
                {c.kind === 'mail' ? c.handle : c.url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')}
                {c.external && <span className="visually-hidden"> (opens in a new tab)</span>}
              </a>
            ))}
          </YamlList>
        )
      return <ContactChips />
  }
}

/** A YAML flow sequence — `[a, b, c]` — whose items are links; it wraps between items only. */
function YamlList({ children }: { children: JSX.Element[] }) {
  const last = children.length - 1
  return (
    <span className="prop-yaml-seq">
      {children.map((c, i) => (
        <Fragment key={i}>
          <span className="prop-yaml-item">
            {i === 0 && <span className="prop-q" aria-hidden="true">[</span>}
            {c}
            <span className="prop-q" aria-hidden="true">{i < last ? ',' : ']'}</span>
          </span>
          {i < last && ' '}
        </Fragment>
      ))}
    </span>
  )
}

/**
 * The facts worth surfacing before the table is opened. Profile keys win;
 * projects, posts and folders fall back to their own first useful fields.
 */
const SUMMARY_ORDER = ['role', 'focus', 'location', 'status', 'version', 'date', 'reading_time', 'notes', 'sort', 'source']

function summaryOf(rows: PropRow[]): string[] {
  const rank = (key: string) => {
    const i = SUMMARY_ORDER.indexOf(key)
    return i === -1 ? SUMMARY_ORDER.length : i
  }
  const out: string[] = []
  for (const row of [...rows].sort((a, b) => rank(a.key) - rank(b.key))) {
    if (out.length === 3) break
    if (row.key === 'type') continue // the tab and section tone already say what kind of note this is
    if (row.value.kind === 'text') out.push(row.value.text)
    else if (row.value.kind === 'number') out.push(String(row.value.value))
  }
  return out
}

/**
 * The note's frontmatter. One compact line under the title (role · focus ·
 * location) opens the full Obsidian Properties table; the </> button flips
 * the table to raw YAML. Nothing is removed — only folded.
 */
export default function Properties({ rows }: { rows: PropRow[] }) {
  const [mode, setMode] = usePersistentState<'ui' | 'source'>('vault-props-mode', 'ui')
  const [open, setOpen] = usePersistentState('vault-props-open', false)
  const bodyId = useId()
  const source = mode === 'source'
  const summary = summaryOf(rows)

  const list = (
    <dl className="props-list" aria-label="Properties">
      {rows.map((r) => (
        <div className={`props-row props-row--${r.value.kind}`} key={r.key}>
          <dt className="props-key">
            {!source && <Icon name={typeIcon(r)} size={14} className="props-type" />}
            <span className="props-key-name">{r.key}</span>
            {source && <span className="props-colon" aria-hidden="true">:</span>}
          </dt>
          <dd className="props-val">
            <Value value={r.value} source={source} />
          </dd>
        </div>
      ))}
    </dl>
  )

  return (
    <div className={`props props--${mode}`}>
      <button
        type="button"
        className={`props-summary${open ? ' is-open' : ''}`}
        aria-expanded={open}
        aria-controls={bodyId}
        aria-label={`${summary.length ? summary.join(', ') : 'Properties'}. ${
          open ? 'Hide properties' : `Show ${rows.length} properties`
        }`}
        onClick={() => setOpen(!open)}
      >
        <span className="props-summary-text">
          {summary.length > 0 ? (
            summary.map((part, i) => (
              <Fragment key={`${part}-${i}`}>
                {i > 0 && (
                  <span className="props-sep" aria-hidden="true">
                    {' · '}
                  </span>
                )}
                <span className="props-part">{part}</span>
              </Fragment>
            ))
          ) : (
            <span className="props-part">Properties</span>
          )}
        </span>
        <Icon name="chevron-down" size={14} className="props-summary-chev" />
      </button>
      {open && (
        <div className="props-body" id={bodyId}>
          <div className="props-head">
            <span className="props-label">Properties</span>
            <button
              type="button"
              className="icon-btn props-mode"
              aria-pressed={source}
              aria-label="Show as YAML source"
              title={source ? 'Show as properties' : 'Show as YAML source'}
              onClick={() => setMode(source ? 'ui' : 'source')}
            >
              <Icon name="code" size={16} />
            </button>
          </div>
          {source ? (
            <div className="props-yaml">
              <div className="props-fence" aria-hidden="true">
                ---
              </div>
              {list}
              <div className="props-fence" aria-hidden="true">
                ---
              </div>
            </div>
          ) : (
            list
          )}
        </div>
      )}
    </div>
  )
}

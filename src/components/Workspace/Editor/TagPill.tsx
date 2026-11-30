import { Link } from 'react-router-dom'
import './TagPill.css'

export function TagPill({ tag, current = false }: { tag: string; current?: boolean }) {
  return (
    <Link
      to={`/tags/${tag}`}
      className={`tag-pill${current ? ' is-current' : ''}`}
      aria-current={current ? 'page' : undefined}
    >
      <span className="tag-hash">#</span>
      {tag}
    </Link>
  )
}

export function TagRow({ tags, current, label = 'Tags' }: { tags: string[]; current?: string; label?: string }) {
  if (tags.length === 0) return null
  return (
    <ul className="tag-row" aria-label={label}>
      {tags.map((t) => (
        <li key={t}>
          <TagPill tag={t} current={t === current} />
        </li>
      ))}
    </ul>
  )
}

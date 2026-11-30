import { Link } from 'react-router-dom'
import type { Crumb } from '../../vault/routes'

/** vault / folder / note — the last crumb is the current page. */
export default function Breadcrumbs({ crumbs, className = '' }: { crumbs: Crumb[]; className?: string }) {
  return (
    <nav aria-label="Breadcrumb" className={`crumbs ${className}`.trim()}>
      <ol>
        {crumbs.map((c, i) => {
          const last = i === crumbs.length - 1
          return (
            <li key={`${c.label}-${i}`} className={last ? 'crumb crumb--current' : 'crumb'}>
              {!last && c.path !== undefined ? (
                <Link to={c.path} className="crumb-link">
                  {c.label}
                </Link>
              ) : (
                <span aria-current={last ? 'page' : undefined}>{c.label}</span>
              )}
              {!last && (
                <span className="crumb-sep" aria-hidden="true">
                  /
                </span>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

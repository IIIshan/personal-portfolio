import { Link } from 'react-router-dom'
import { NOTE_LIST } from '../vault/notes'
import { useShell } from '../shell/ShellContext'
import { SHORTCUT_LABEL } from '../shell/platform'
import Callout from '../components/Workspace/Editor/Callout'
import WikiLink from '../components/Workspace/Editor/WikiLink'
import { Icon } from '../components/icons'
import { ContactChips } from '../components/Contact/Contact'
import { notePath } from '../components/Workspace/Editor/NoteCard'

/**
 * NH7: the missing note drawn as Obsidian draws an unresolved link — a hollow
 * dashed node, a dashed edge, and the one note it could have been: profile.
 * Decorative (the actions below say the same thing in words).
 */
function DanglingLink() {
  return (
    <svg className="dangling" viewBox="0 0 360 92" role="presentation" aria-hidden="true" focusable="false">
      <line className="dangling-edge" x1="74" y1="38" x2="282" y2="38" />
      <circle className="dangling-ghost" cx="56" cy="38" r="16" />
      <text className="dangling-q" x="56" y="43" textAnchor="middle">
        ?
      </text>
      <circle className="dangling-node" cx="300" cy="38" r="10" />
      <circle className="dangling-halo" cx="300" cy="38" r="16" />
      <text className="dangling-label" x="56" y="80" textAnchor="middle">
        unresolved
      </text>
      <text className="dangling-label dangling-label--on" x="300" y="80" textAnchor="middle">
        profile.md
      </text>
    </svg>
  )
}

/** 404 as an unresolved-link note. The requested path is intentionally not echoed. */
export default function NotFoundView() {
  const { openPalette } = useShell()
  return (
    <article className="note tone-neutral note--notfound" aria-labelledby="note-title">
      <header className="note-head">
        <p className="note-kicker">error 404</p>
        <h1 id="note-title" className="note-title">
          Note not found
        </h1>
      </header>
      <div className="note-body">
        <Callout type="warning" label="Unresolved link" foldable={false}>
          <p>
            This link points to a note that isn’t in the vault. It may have been renamed, or it was never
            written.
          </p>
        </Callout>
        <DanglingLink />
        <div className="action-row">
          <Link to="/" className="btn btn--primary tone-profile">
            Open profile.md
          </Link>
          <button type="button" className="btn" onClick={openPalette}>
            <Icon name="search" size={14} />
            Quick switcher <kbd>{SHORTCUT_LABEL}</kbd>
          </button>
          <Link to="/graph" className="btn">
            <Icon name="graph" size={14} />
            Graph view
          </Link>
        </div>
        <div className="notfound-contact">
          <span className="notfound-contact-label">Or reach me directly</span>
          <ContactChips />
        </div>
        <h2 className="foot-title notfound-list-title">All notes</h2>
        <ul className="notfound-list">
          {NOTE_LIST.map((n) => (
            <li key={n.id} className={`tone-${n.section}`}>
              <WikiLink to={n.id} />
              <span className="notfound-path">{notePath(n)}</span>
            </li>
          ))}
        </ul>
      </div>
    </article>
  )
}

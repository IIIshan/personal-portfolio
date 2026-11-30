import { Link } from 'react-router-dom'
import { useShell } from '../shell/ShellContext'
import { SHORTCUT_LABEL } from '../shell/platform'
import { Icon } from '../components/icons'

/** Every tab closed — Obsidian's "No file is open" pane. */
export default function EmptyView() {
  const { openPalette } = useShell()
  return (
    <section className="empty-pane" aria-labelledby="empty-title">
      <h1 id="empty-title" className="empty-title">
        No file is open
      </h1>
      <ul className="empty-actions">
        <li>
          <button type="button" className="empty-action" onClick={openPalette}>
            <Icon name="search" size={14} /> Go to file <kbd>{SHORTCUT_LABEL}</kbd>
          </button>
        </li>
        <li>
          <Link to="/" className="empty-action">
            Open profile.md
          </Link>
        </li>
        <li>
          <Link to="/graph" className="empty-action">
            Open graph view
          </Link>
        </li>
      </ul>
    </section>
  )
}

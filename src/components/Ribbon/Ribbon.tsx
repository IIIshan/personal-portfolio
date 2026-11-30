import { Link } from 'react-router-dom'
import { useShell } from '../../shell/ShellContext'
import { Icon } from '../icons'
import { SHORTCUT_LABEL } from '../../shell/platform'
import ThemeToggle from '../ThemeToggle/ThemeToggle'
import './Ribbon.css'

/**
 * Obsidian-style ribbon: the tablet action strip (768–1023px). ≥1024px the
 * inline sidebar, view header and command palette take over its jobs.
 * Tooltips name the keyboard shortcut; the bottom group holds help + theme.
 */
export default function Ribbon() {
  const { sidebarOpen, toggleSidebar, openPalette, openShortcuts, view, meta, theme } = useShell()
  const onTags = view.kind === 'tags' || view.kind === 'tag'

  return (
    <nav className={`ribbon tone-${meta.tone}`} aria-label="Vault">
      <button
        type="button"
        className="icon-btn ribbon-btn"
        aria-label="File explorer"
        aria-pressed={sidebarOpen}
        data-tip="File explorer"
        onClick={toggleSidebar}
      >
        <Icon name="sidebar-left" size={18} />
      </button>
      <button
        type="button"
        className="icon-btn ribbon-btn"
        aria-label={`Quick switcher (${SHORTCUT_LABEL})`}
        data-tip={`Quick switcher  ${SHORTCUT_LABEL}`}
        onClick={openPalette}
      >
        <Icon name="search" size={18} />
      </button>
      <Link
        to="/graph"
        className="icon-btn ribbon-btn"
        aria-label="Graph view"
        aria-current={view.kind === 'graph' ? 'page' : undefined}
        data-tip="Graph view  g g"
      >
        <Icon name="graph" size={18} />
      </Link>
      <Link
        to="/tags"
        className={`icon-btn ribbon-btn${onTags ? ' is-active' : ''}`}
        aria-label="Tags"
        aria-current={view.kind === 'tags' ? 'page' : undefined}
        data-tip="Tags  g t"
      >
        <Icon name="tags" size={18} />
      </Link>
      <div className="ribbon-bottom">
        <button
          type="button"
          className="icon-btn ribbon-btn ribbon-help"
          aria-label="Keyboard shortcuts (?)"
          data-tip="Keyboard shortcuts  ?"
          onClick={openShortcuts}
        >
          <Icon name="keyboard" size={18} />
        </button>
        <ThemeToggle
          className="ribbon-btn"
          size={18}
          tip={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
        />
      </div>
    </nav>
  )
}

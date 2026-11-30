import { Link } from 'react-router-dom'
import { useShell } from '../../shell/ShellContext'
import { formatNumber } from '../../vault/slug'
import { Icon } from '../icons'
import ThemeToggle from '../ThemeToggle/ThemeToggle'
import Breadcrumbs from './Breadcrumbs'
import { useFirstVisitHint } from '../../motion/useFirstVisitHint'
import './MobileBars.css'

/** Phone top bar: files drawer + where-am-I breadcrumb (vault root is implied). */
export function MobileTopBar({ onOpenDrawer, drawerOpen }: { onOpenDrawer: () => void; drawerOpen: boolean }) {
  const { meta, isEmpty } = useShell()
  const crumbs = meta.crumbs.length > 1 ? meta.crumbs.slice(1) : meta.crumbs
  return (
    <header className="mobile-top">
      <button
        type="button"
        className="icon-btn mobile-btn"
        aria-label="Open file explorer"
        aria-expanded={drawerOpen}
        aria-controls="sidebar"
        onClick={onOpenDrawer}
      >
        <Icon name="menu" size={20} />
      </button>
      {isEmpty ? (
        <span className="mobile-top-empty">No file is open</span>
      ) : (
        <Breadcrumbs crumbs={crumbs} className={`mobile-crumbs tone-${meta.tone}`} />
      )}
    </header>
  )
}

/** Phone bottom bar: the status bar turned into a thumb-reachable toolbar. */
export function MobileBottomBar() {
  const { meta, isEmpty, openPalette, sheetOpen, setSheetOpen, view } = useShell()
  const s = isEmpty ? {} : meta.stats
  const pulse = useFirstVisitHint()
  // Each part is its own span so the narrowest phones can drop the word count.
  const stats = [
    { k: 'reading', text: s.reading ?? '' },
    { k: 'words', text: s.words !== undefined ? `${formatNumber(s.words)} words` : '' },
    { k: 'summary', text: s.summary ?? '' },
  ].filter((p) => p.text)

  return (
    <footer className="mobile-bottom" aria-label="Status bar">
      <span className="mobile-stats">
        {stats.map((p, i) => (
          <span key={p.k} className={`ms-part ms-part--${p.k}`}>
            {i > 0 && ' · '}
            {p.text}
          </span>
        ))}
      </span>
      <div className="mobile-actions">
        <button
          type="button"
          className={`icon-btn mobile-btn${pulse ? ' hint-pulse' : ''}`}
          aria-label="Search the vault"
          onClick={openPalette}
        >
          <Icon name="search" size={20} />
        </button>
        <Link
          to="/graph"
          className="icon-btn mobile-btn"
          aria-label="Graph view"
          aria-current={view.kind === 'graph' ? 'page' : undefined}
        >
          <Icon name="graph" size={20} />
        </Link>
        <button
          type="button"
          className="icon-btn mobile-btn"
          aria-label="Outline, backlinks and tags"
          aria-expanded={sheetOpen}
          aria-controls="right-panel"
          aria-haspopup="dialog"
          disabled={!meta.hasPanel || isEmpty}
          onClick={() => setSheetOpen(true)}
        >
          <Icon name="list" size={20} />
        </button>
        <ThemeToggle className="mobile-btn" size={20} />
      </div>
    </footer>
  )
}

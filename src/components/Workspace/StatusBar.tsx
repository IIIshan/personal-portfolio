import { useShell } from '../../shell/ShellContext'
import { FOOTER_IDS } from '../../vault/notes'
import { formatNumber, plural } from '../../vault/slug'
import { SHORTCUT_LABEL } from '../../shell/platform'
import { useFirstVisitHint } from '../../motion/useFirstVisitHint'
import { Icon } from '../icons'
import './StatusBar.css'

/**
 * Obsidian 1.x status bar: a full-width footer row at the bottom of the
 * workspace holding backlinks · words · reading time · ⌘K. It sits in normal
 * flow after the scrolling body, so note text can never pass underneath it.
 * Vault stats and theme live in the sidebar footer. Lower-priority items drop
 * out as the window narrows.
 */
export default function StatusBar() {
  const { meta, isEmpty, openPalette, scrollToId, panelDocked } = useShell()
  const s = isEmpty ? {} : meta.stats
  const pulse = useFirstVisitHint()

  // Mentions live in the docked panel at ≥1200px, otherwise in the note footer.
  const showMentions = () => {
    if (panelDocked) {
      const toggle = document.querySelector<HTMLElement>('#rp-h-mentions button')
      toggle?.scrollIntoView({ block: 'nearest' })
      toggle?.focus()
    } else {
      scrollToId(FOOTER_IDS.mentions)
    }
  }

  return (
    <footer className="statusbar" aria-label="Status bar">
      <div className="sb-group sb-right">
        {s.backlinks !== undefined && (
          <button
            type="button"
            className="sb-item sb-btn"
            onClick={showMentions}
            title="Show linked mentions"
          >
            <Icon name="link" size={14} />
            {plural(s.backlinks, 'backlink')}
          </button>
        )}
        {s.words !== undefined && (
          <span className="sb-item sb-drop-sm">{formatNumber(s.words)} words</span>
        )}
        {s.reading && (
          <span className="sb-item">{s.reading} read</span>
        )}
        {s.summary && <span className="sb-item">{s.summary}</span>}
        <button
          type="button"
          className={`sb-item sb-btn sb-cmdk${pulse ? ' hint-pulse' : ''}`}
          onClick={openPalette}
          title="Quick switcher"
        >
          <kbd>{SHORTCUT_LABEL}</kbd>
          <span className="visually-hidden"> — open the quick switcher</span>
        </button>
      </div>
    </footer>
  )
}

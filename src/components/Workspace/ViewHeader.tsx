import { useNavigate } from 'react-router-dom'
import { useShell } from '../../shell/ShellContext'
import { Icon } from '../icons'
import Breadcrumbs from './Breadcrumbs'
import './ViewHeader.css'

/** Obsidian's view header: history arrows · breadcrumb · pane actions. */
export default function ViewHeader() {
  const navigate = useNavigate()
  const {
    meta,
    isEmpty,
    isDesktop,
    isWide,
    panelOpen,
    sheetOpen,
    togglePanel,
    setSheetOpen,
    sidebarOpen,
    toggleSidebar,
    canGoBack,
    canGoForward,
  } = useShell()
  const showPanelToggle = meta.hasPanel && !isEmpty
  const panelShown = showPanelToggle && (isWide ? panelOpen : sheetOpen)

  return (
    <div className={`view-header tone-${meta.tone}`}>
      <div className="vh-nav">
        {isDesktop && !sidebarOpen && (
          <button
            type="button"
            className="icon-btn vh-sidebar"
            aria-label="File explorer"
            aria-expanded={false}
            aria-controls="sidebar"
            title="File explorer"
            onClick={toggleSidebar}
          >
            <Icon name="sidebar-left" size={16} />
          </button>
        )}
        <button
          type="button"
          className="icon-btn"
          aria-label="Navigate back"
          title="Navigate back"
          disabled={!canGoBack}
          onClick={() => navigate(-1)}
        >
          <Icon name="arrow-left" size={16} />
        </button>
        <button
          type="button"
          className="icon-btn"
          aria-label="Navigate forward"
          title="Navigate forward"
          disabled={!canGoForward}
          onClick={() => navigate(1)}
        >
          <Icon name="arrow-right" size={16} />
        </button>
      </div>

      {!isEmpty && <Breadcrumbs crumbs={meta.crumbs} className="vh-crumbs" />}

      <div className="vh-actions">
        {showPanelToggle && (
          <button
            type="button"
            className="icon-btn vh-toggle vh-toggle--labelled"
            aria-label={panelShown ? 'Hide outline, backlinks and tags' : 'Show outline, backlinks and tags'}
            aria-expanded={panelShown}
            aria-controls="right-panel"
            aria-haspopup={isWide ? undefined : 'dialog'}
            title="Outline, backlinks and tags"
            onClick={isWide ? togglePanel : () => setSheetOpen(true)}
          >
            <Icon name="sidebar-right" size={16} />
            <span>Outline</span>
          </button>
        )}
      </div>
    </div>
  )
}

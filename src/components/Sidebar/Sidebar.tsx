import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { FILE_TREE } from '../../data/fileTree'
import type { FileNode, TreeIcon } from '../../data/fileTree'
import { NOTES, TAG_LIST } from '../../vault/notes'
import { useShell } from '../../shell/ShellContext'
import { useFocusTrap } from '../../hooks/useFocusTrap'
import { usePersistentState } from '../../hooks/usePersistentState'
import { Icon } from '../icons'
import type { IconName } from '../icons'
import { ContactIcons } from '../Contact/Contact'
import VaultMenu from './VaultMenu'
import './Sidebar.css'

/** Section icons in the section tone; folders swap folder ↔ folder-open. */
const iconFor = (icon: TreeIcon, open = false): IconName => {
  switch (icon) {
    case 'user':
      return 'user'
    case 'layers':
      return 'layers'
    case 'folder':
      return open ? 'folder-open' : 'folder'
    case 'project':
      return 'file-code'
    case 'post':
      return 'file-text'
  }
}

const toneOf = (id: string) => NOTES.get(id)?.section ?? 'neutral'

const defaultFolders = () =>
  Object.fromEntries(FILE_TREE.filter((n) => n.isFolder).map((n) => [n.id, n.defaultOpen ?? false]))

interface SidebarProps {
  mode: 'inline' | 'drawer'
  open: boolean
  onClose: () => void
}

export default function Sidebar({ mode, open, onClose }: SidebarProps) {
  const { meta, view, isEmpty } = useShell()
  const [folders, setFolders] = usePersistentState<Record<string, boolean>>('vault-folders', defaultFolders)
  const ref = useRef<HTMLElement>(null)
  const isDrawer = mode === 'drawer'

  // Opening the drawer lands on the current file (not "Collapse all folders").
  useFocusTrap(ref, isDrawer && open, onClose, '[aria-current="page"]')

  // Reveal the active note: open its folder when navigating into it.
  const activeFolder = view.kind === 'note' ? view.note.folder : null
  useEffect(() => {
    if (activeFolder) setFolders((f) => (f[activeFolder] ? f : { ...f, [activeFolder]: true }))
  }, [activeFolder, setFolders])

  if (!isDrawer && !open) return null

  const folderIds = FILE_TREE.filter((n) => n.isFolder).map((n) => n.id)
  const allOpen = folderIds.every((id) => folders[id])
  const setAll = (value: boolean) => setFolders(Object.fromEntries(folderIds.map((id) => [id, value])))
  const afterNavigate = () => {
    if (isDrawer) onClose()
  }

  const renderNote = (node: FileNode, depth: number) => {
    const active = !isEmpty && meta.path === node.path
    return (
      <li key={node.id}>
        <Link
          to={node.path}
          className={`tree-item tone-${toneOf(node.id)}${active ? ' is-active' : ''}`}
          style={{ '--depth': depth } as React.CSSProperties}
          aria-current={active ? 'page' : undefined}
          onClick={afterNavigate}
        >
          <span className="tree-icon">
            <Icon name={iconFor(node.icon)} size={16} />
          </span>
          <span className="tree-label">{node.label}</span>
        </Link>
      </li>
    )
  }

  const renderFolder = (node: FileNode) => {
    const isOpen = !!folders[node.id]
    const active = !isEmpty && meta.path === node.path
    const groupId = `tree-group-${node.id}`
    return (
      <li key={node.id} className="tree-folder">
        <div className={`tree-folder-row tone-${toneOf(node.id)}${active ? ' is-active' : ''}`}>
          <button
            type="button"
            className={`tree-chevron${isOpen ? ' is-open' : ''}`}
            aria-expanded={isOpen}
            aria-controls={groupId}
            aria-label={`${node.label} folder`}
            onClick={() => setFolders((f) => ({ ...f, [node.id]: !isOpen }))}
          >
            <Icon name="chevron-right" size={14} />
          </button>
          <Link
            to={node.path}
            className="tree-item tree-item--folder"
            aria-current={active ? 'page' : undefined}
            onClick={afterNavigate}
          >
            <span className="tree-icon">
              <Icon name={iconFor(node.icon, isOpen)} size={16} />
            </span>
            <span className="tree-label">{node.label}</span>
          </Link>
        </div>
        {isOpen && (
          <ul id={groupId} className="tree-children">
            {node.children?.map((child) => renderNote(child, 1))}
          </ul>
        )}
      </li>
    )
  }

  return (
    <>
      {isDrawer && (
        <div className={`drawer-scrim${open ? ' is-open' : ''}`} onClick={onClose} aria-hidden="true" />
      )}
      <aside
        ref={ref}
        id="sidebar"
        className={`sidebar sidebar--${mode}${open ? ' is-open' : ''}`}
        aria-label="File explorer"
        role={isDrawer && open ? 'dialog' : undefined}
        aria-modal={isDrawer && open ? true : undefined}
      >
        <div className="sidebar-header">
          <span className="sidebar-title" aria-hidden="true">
            Files
          </span>
          <div className="sidebar-actions">
            <button
              type="button"
              className="icon-btn"
              aria-label={allOpen ? 'Collapse all folders' : 'Expand all folders'}
              title={allOpen ? 'Collapse all folders' : 'Expand all folders'}
              onClick={() => setAll(!allOpen)}
            >
              <Icon name={allOpen ? 'collapse-all' : 'expand-all'} size={16} />
            </button>
            {isDrawer ? (
              <button type="button" className="icon-btn" aria-label="Close file explorer" onClick={onClose} data-autofocus="">
                <Icon name="close" size={20} />
              </button>
            ) : (
              <button
                type="button"
                className="icon-btn"
                aria-label="Hide file explorer"
                title="Hide file explorer"
                onClick={onClose}
              >
                <Icon name="sidebar-left" size={16} />
              </button>
            )}
          </div>
        </div>

        <div className="sidebar-scroll">
          <nav className="tree" aria-label="Files">
            <ul>{FILE_TREE.map((node) => (node.isFolder ? renderFolder(node) : renderNote(node, 0)))}</ul>
          </nav>
          <TagsPane onNavigate={afterNavigate} />
        </div>

        <div className="sidebar-foot">
          <VaultMenu onNavigate={afterNavigate} />
          <ContactIcons size={isDrawer ? 20 : 16} />
        </div>
      </aside>
    </>
  )
}

function TagsPane({ onNavigate }: { onNavigate: () => void }) {
  const { view } = useShell()
  const [open, setOpen] = usePersistentState('vault-tags-pane-open', false)
  const activeTag = view.kind === 'tag' ? view.tag : null

  return (
    <section className="pane" aria-labelledby="tags-pane-title">
      <div className="pane-head">
        <h2 className="pane-title" id="tags-pane-title">
          <button
            type="button"
            className={`pane-toggle${open ? ' is-open' : ''}`}
            aria-expanded={open}
            aria-controls="tags-pane-list"
            onClick={() => setOpen(!open)}
          >
            <Icon name="chevron-right" size={14} />
            Tags
          </button>
        </h2>
        <Link to="/tags" className="pane-link" onClick={onNavigate}>
          view all
        </Link>
      </div>
      {open && (
        <ul className="pane-list" id="tags-pane-list">
          {TAG_LIST.map((t) => (
            <li key={t.tag}>
              <Link
                to={`/tags/${t.tag}`}
                className={`pane-item${activeTag === t.tag ? ' is-active' : ''}`}
                aria-current={activeTag === t.tag ? 'page' : undefined}
                onClick={onNavigate}
              >
                <span className="pane-item-label">
                  <span className="pane-hash">#</span>
                  {t.tag}
                </span>
                <span className="pane-item-count" aria-label={`${t.count} notes`}>
                  {t.count}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

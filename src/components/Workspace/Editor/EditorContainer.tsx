import { useEffect, useLayoutEffect, useRef } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'
import { useShell } from '../../../shell/ShellContext'
import { tabId } from '../Tabs'
import ProfileView from '../../../views/ProfileView'
import StackView from '../../../views/StackView'
import ProjectView from '../../../views/ProjectView'
import PostView from '../../../views/PostView'
import FolderView from '../../../views/FolderView'
import TagView from '../../../views/TagView'
import TagsIndexView from '../../../views/TagsIndexView'
import GraphView from '../../../views/GraphView'
import NotFoundView from '../../../views/NotFoundView'
import EmptyView from '../../../views/EmptyView'
import './EditorContainer.css'
import './Note.css'
import '../../../views/views.css'

/** Scroll position per view, so tabs and back/forward return to where you were. */
const scrollMemory = new Map<string, number>()

function safeDecode(s: string): string {
  try {
    return decodeURIComponent(s)
  } catch {
    return ''
  }
}

export default function EditorContainer() {
  const { view, meta, isEmpty, isMobile, scrollRef } = useShell()
  const location = useLocation()
  const navType = useNavigationType()
  const firstRun = useRef(true)
  const viewKey = isEmpty ? 'empty' : meta.key || 'notfound'

  // Remember the scroll offset of the current view.
  useEffect(() => {
    const el = scrollRef.current
    if (!el) return
    const onScroll = () => scrollMemory.set(viewKey, el.scrollTop)
    el.addEventListener('scroll', onScroll, { passive: true })
    return () => el.removeEventListener('scroll', onScroll)
  }, [viewKey, scrollRef])

  // On every navigation: jump to #hash, restore (tabs/back), or start at the top.
  useLayoutEffect(() => {
    const el = scrollRef.current
    if (!el) return
    const hash = location.hash ? safeDecode(location.hash.slice(1)) : ''
    const target = hash ? document.getElementById(hash) : null
    const state = location.state as { restore?: boolean } | null

    if (target === el) {
      // Skip link (#editor-content): focus lands on the scroller; keep position.
    } else if (target && el.contains(target)) {
      const top = target.getBoundingClientRect().top - el.getBoundingClientRect().top + el.scrollTop - 16
      el.scrollTop = Math.max(0, top)
    } else if (navType === 'POP' || state?.restore) {
      el.scrollTop = scrollMemory.get(viewKey) ?? 0
    } else {
      el.scrollTop = 0
    }

    // Keyboard users: if the focused link was unmounted by the view change,
    // continue from the top of the new note instead of the document start.
    if (!firstRun.current) {
      const active = document.activeElement
      if (!active || active === document.body || !document.contains(active)) {
        el.focus({ preventScroll: true })
      }
    }
    firstRun.current = false
    // viewKey: also re-run when the pane changes without a navigation (last tab closed)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.key, viewKey])

  let content: JSX.Element
  if (isEmpty) content = <EmptyView />
  else {
    switch (view.kind) {
      case 'note': {
        const n = view.note
        switch (n.type) {
          case 'profile':
            content = <ProfileView note={n} />
            break
          case 'stack':
            content = <StackView note={n} />
            break
          case 'project':
            content = <ProjectView note={n} />
            break
          case 'post':
            content = <PostView note={n} />
            break
          case 'folder':
            content = <FolderView note={n} />
            break
        }
        break
      }
      case 'graph':
        content = <GraphView />
        break
      case 'tags':
        content = <TagsIndexView />
        break
      case 'tag':
        content = <TagView tag={view.tag} />
        break
      case 'notfound':
        content = <NotFoundView />
        break
    }
  }

  // Phones have no tab strip, so the pane is only a tabpanel on desktop.
  const hasTab = !isMobile && !isEmpty && meta.key !== ''
  const wide = !isEmpty && view.kind === 'graph'

  return (
    <div
      ref={scrollRef}
      id="editor-content"
      className={`editor-scroll${wide ? ' editor-scroll--wide' : ''}`}
      tabIndex={-1}
      role={hasTab ? 'tabpanel' : undefined}
      aria-labelledby={hasTab ? tabId(meta.key) : undefined}
    >
      <div key={viewKey} className="editor-inner">
        {content}
      </div>
    </div>
  )
}

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate, useNavigationType } from 'react-router-dom'
import { VAULT_TITLE } from './data/content'
import { resolveView, viewMeta } from './vault/routes'
import type { ViewMeta } from './vault/routes'
import { useTheme } from './hooks/useTheme'
import { DESKTOP_MQ, MOBILE_MQ, WIDE_MQ, prefersReducedMotion, useMediaQuery } from './hooks/useMediaQuery'
import { usePersistentState } from './hooks/usePersistentState'
import { ShellContext } from './shell/ShellContext'
import type { Shell } from './shell/ShellContext'
import Ribbon from './components/Ribbon/Ribbon'
import Sidebar from './components/Sidebar/Sidebar'
import Tabs from './components/Workspace/Tabs'
import type { Tab } from './components/Workspace/Tabs'
import ViewHeader from './components/Workspace/ViewHeader'
import EditorContainer from './components/Workspace/Editor/EditorContainer'
import StatusBar from './components/Workspace/StatusBar'
import { MobileTopBar, MobileBottomBar } from './components/Workspace/MobileBars'
import RightPanel from './components/RightPanel/RightPanel'
import CommandPalette from './components/CommandPalette/CommandPalette'
import HoverPreview from './components/HoverPreview/HoverPreview'
import BootSequence from './components/BootSequence/BootSequence'
import Toaster from './motion/Toaster'
import PointerFx from './motion/PointerFx'
import ReadingProgress from './motion/ReadingProgress'
import Shortcuts from './motion/Shortcuts'
import { withViewTransition } from './motion/viewTransition'
import { revealTarget } from './motion/folds'
import { markJump } from './motion/jump'
import './App.css'

const HOME_PATH = '/'
/** Obsidian keeps every tab; a portfolio reads better with a short strip. */
const MAX_TABS = 7

function tabFor(meta: ViewMeta, usedAt: number): Tab {
  return { key: meta.key, path: meta.path, label: meta.tabLabel, tone: meta.tone, usedAt }
}

function initialTabs(meta: ViewMeta): Tab[] {
  const home = tabFor(viewMeta(resolveView(HOME_PATH)), 0)
  if (!meta.key || meta.key === home.key) return [{ ...home, usedAt: 1 }]
  return [home, tabFor(meta, 1)]
}

/** Open (or refresh) the tab for `meta`; past MAX_TABS the least recently used tab goes. */
function withTab(tabs: Tab[], meta: ViewMeta, usedAt: number): Tab[] {
  if (!meta.key) return tabs // 404s never open a tab
  const next = tabs.some((t) => t.key === meta.key)
    ? tabs.map((t) => (t.key === meta.key ? { ...t, usedAt } : t))
    : [...tabs, tabFor(meta, usedAt)]
  if (next.length <= MAX_TABS) return next
  const evict = next.filter((t) => t.key !== meta.key).reduce((a, b) => (b.usedAt < a.usedAt ? b : a))
  return next.filter((t) => t !== evict)
}

function setMetaDescription(text: string) {
  const el = document.querySelector<HTMLMetaElement>('meta[name="description"]')
  if (el) el.content = text
}

/** Unknown paths are served with HTTP 200 (SPA fallback): keep them out of search indexes. */
function setNoIndex(on: boolean) {
  let el = document.querySelector<HTMLMetaElement>('meta[name="robots"]')
  if (on && !el) {
    el = document.createElement('meta')
    el.name = 'robots'
    el.content = 'noindex'
    document.head.appendChild(el)
  } else if (!on && el) {
    el.remove()
  }
}

function historyIdx(): number {
  const s = window.history.state as { idx?: unknown } | null
  return s && typeof s.idx === 'number' ? s.idx : 0
}

const TYPING = 'input, textarea, select, [contenteditable]:not([contenteditable="false"])'
/** Non-scrolling chrome: page keys pressed there scroll the note instead. */
const CHROME = '.ribbon, .tabs, .view-header, .statusbar, .mobile-top, .mobile-bottom'

export default function App() {
  const location = useLocation()
  const navigate = useNavigate()
  const navType = useNavigationType()
  const { theme, toggleTheme } = useTheme()
  const isMobile = useMediaQuery(MOBILE_MQ)
  const isDesktop = useMediaQuery(DESKTOP_MQ)
  const isWide = useMediaQuery(WIDE_MQ)

  const view = useMemo(() => resolveView(location.pathname), [location.pathname])
  const meta = useMemo(() => viewMeta(view), [view])

  // The boot log greets the home page only: a shared link to a post (or a
  // #section) opens straight onto the reading, and counts as "booted".
  const [booted, setBooted] = useState(() => {
    if (prefersReducedMotion()) return true
    try {
      if (location.pathname !== '/' || location.hash) {
        sessionStorage.setItem('boot-shown', '1')
        return true
      }
      return !!sessionStorage.getItem('boot-shown')
    } catch {
      return true
    }
  })

  // ── Tabs ──────────────────────────────────────────────────────────────────
  // The tab is opened while rendering (not in an effect), so the first commit
  // of a navigation already shows the note: #anchor scrolling, the document
  // title and the live announcement never see a transient "No file is open".
  const [tabs, setTabs] = useState<Tab[]>(() => initialTabs(meta))
  const [nav, setNav] = useState({ key: location.key, clock: 1 })
  if (nav.key !== location.key) {
    const clock = nav.clock + 1
    setNav({ key: location.key, clock })
    // location.key: re-open a tab even when navigating to the URL already shown
    setTabs(withTab(tabs, meta, clock))
  }

  const isEmpty = meta.key !== '' && !tabs.some((t) => t.key === meta.key)

  const selectTab = useCallback(
    (tab: Tab) => {
      if (tab.key !== meta.key) navigate(tab.path, { state: { restore: true } })
    },
    [meta.key, navigate]
  )

  const closeTab = useCallback(
    (tab: Tab) => {
      const index = tabs.findIndex((t) => t.key === tab.key)
      const remaining = tabs.filter((t) => t.key !== tab.key)
      if (tab.key === meta.key) {
        // One view transition for "tab gone + next note shown" (never a flash of the empty pane).
        withViewTransition(() => {
          setTabs(remaining)
          if (remaining.length > 0) {
            const next = remaining[Math.min(index, remaining.length - 1)]
            navigate(next.path, { state: { restore: true } })
          }
        })
      } else {
        setTabs(remaining)
      }
    },
    [tabs, meta.key, navigate]
  )

  // ── Document title / description / announcements ──────────────────────────
  const [announcement, setAnnouncement] = useState('')
  const firstNav = useRef(true)
  useEffect(() => {
    document.title = isEmpty ? `No file is open — ${VAULT_TITLE}` : meta.docTitle
    setMetaDescription(meta.description)
    setNoIndex(view.kind === 'notfound')
    if (firstNav.current) {
      firstNav.current = false
      return
    }
    setAnnouncement(isEmpty ? 'No file is open' : `${meta.tabLabel} opened`)
  }, [meta, isEmpty, view.kind])

  // ── Back / forward availability (router keeps an index in history.state) ──
  const [hist, setHist] = useState(() => ({ idx: historyIdx(), max: historyIdx() }))
  useEffect(() => {
    const idx = historyIdx()
    setHist((h) => (navType === 'PUSH' ? { idx, max: idx } : { idx, max: Math.max(h.max, idx) }))
  }, [location.key, navType])

  // ── Panels ───────────────────────────────────────────────────────────────
  const [sidebarPref, setSidebarPref] = usePersistentState<'open' | 'closed' | 'auto'>('vault-sidebar', 'auto')
  const sidebarInline = sidebarPref === 'auto' ? isDesktop : sidebarPref === 'open'
  const [drawerOpen, setDrawerOpen] = useState(false)
  const sidebarOpen = isMobile ? drawerOpen : sidebarInline

  const toggleSidebar = useCallback(() => {
    if (isMobile) setDrawerOpen((o) => !o)
    else setSidebarPref(sidebarInline ? 'closed' : 'open')
  }, [isMobile, sidebarInline, setSidebarPref])

  // Closed on every viewport until the visitor asks for it; their choice then sticks.
  const [panelPref, setPanelPref] = usePersistentState<'open' | 'closed'>('vault-panel-pref', 'closed')
  const panelOpen = panelPref === 'open'
  const togglePanel = useCallback(() => setPanelPref(panelOpen ? 'closed' : 'open'), [panelOpen, setPanelPref])
  const [sheetOpen, setSheetOpen] = useState(false)

  // Close transient layers on navigation and when the layout changes.
  useEffect(() => {
    setDrawerOpen(false)
    setSheetOpen(false)
  }, [location.pathname])
  useEffect(() => {
    if (!isMobile) setDrawerOpen(false)
    if (isWide) setSheetOpen(false)
  }, [isMobile, isWide])

  const showInfo = useCallback(() => {
    if (isWide) setPanelPref('open')
    else setSheetOpen(true)
  }, [isWide, setPanelPref])

  // ── Quick switcher ───────────────────────────────────────────────────────
  const [paletteOpen, setPaletteOpen] = useState(false)
  const openPalette = useCallback(() => setPaletteOpen(true), [])
  const [shortcutsOpen, setShortcutsOpen] = useState(false)
  const openShortcuts = useCallback(() => setShortcutsOpen(true), [])

  // ── Editor scrolling ─────────────────────────────────────────────────────
  const scrollRef = useRef<HTMLDivElement>(null)
  const scrollToId = useCallback((id: string) => {
    const scroller = scrollRef.current
    const target = document.getElementById(id)
    if (!scroller || !target || !scroller.contains(target)) return
    revealTarget(target) // a folded section opens before the jump
    markJump() // figures passed on the way are shown drawn, not mid-draw
    const top = target.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop - 16
    scroller.scrollTo({ top: Math.max(0, top), behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
    // Keyboard reading continues from the section (like a same-page #link).
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1')
    target.focus({ preventScroll: true })
    // Shareable URL without a history entry per click; keep the router's state.
    window.history.replaceState(window.history.state, '', `#${encodeURIComponent(id)}`)
  }, [])

  // The note scrolls inside #editor-content, not the document. When nothing in
  // the note has focus (fresh load, after the boot log, focus left on a chrome
  // control) page keys would scroll nothing; route them to the note. Inputs,
  // buttons (Space), tabs (arrows/Home/End) and open dialogs are left alone.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return
      const scroller = scrollRef.current
      const t = e.target instanceof HTMLElement ? e.target : null
      if (!scroller || !t || document.querySelector('[aria-modal="true"]')) return
      if (t.closest(TYPING)) return
      const sidebarScroll = t.closest('.sidebar--inline')?.querySelector<HTMLElement>('.sidebar-scroll')
      const idle = t === document.body || !!t.closest(CHROME) || (!!sidebarScroll && sidebarScroll.scrollHeight <= sidebarScroll.clientHeight)
      if (!idle) return
      const pressable = t.matches('button, [role="button"], [role="tab"], summary, select')
      const page = scroller.clientHeight * 0.9
      let by: number | null = null
      let to: number | null = null
      switch (e.key) {
        case 'PageDown':
          by = page
          break
        case 'PageUp':
          by = -page
          break
        case ' ':
          if (pressable) return
          by = e.shiftKey ? -page : page
          break
        case 'ArrowDown':
          by = 48
          break
        case 'ArrowUp':
          by = -48
          break
        case 'Home':
          to = 0
          break
        case 'End':
          to = scroller.scrollHeight
          break
        default:
          return
      }
      e.preventDefault()
      const behavior = prefersReducedMotion() ? 'auto' : 'smooth'
      if (to !== null) scroller.scrollTo({ top: to, behavior })
      else if (by !== null) scroller.scrollBy({ top: by, behavior })
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  const showInlinePanel = isWide && panelOpen && meta.hasPanel && !isEmpty
  const showSheet = !isWide && sheetOpen && meta.hasPanel && !isEmpty

  const shell: Shell = {
    view,
    meta,
    isEmpty,
    theme,
    toggleTheme,
    openPalette,
    openShortcuts,
    isMobile,
    isDesktop,
    isWide,
    sidebarOpen,
    toggleSidebar,
    panelOpen,
    panelDocked: showInlinePanel,
    togglePanel,
    sheetOpen,
    setSheetOpen,
    showInfo,
    canGoBack: hist.idx > 0,
    canGoForward: hist.idx < hist.max,
    scrollRef,
    scrollToId,
  }

  const appClass = [
    'app',
    isMobile ? 'app--mobile' : 'app--desktop',
    !isMobile && sidebarInline ? 'has-sidebar' : '',
    showInlinePanel ? 'has-panel' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <ShellContext.Provider value={shell}>
      {!booted && <BootSequence onDone={() => setBooted(true)} />}
      <div className={appClass}>
        {!isMobile && !isDesktop && <Ribbon />}
        <Sidebar
          mode={isMobile ? 'drawer' : 'inline'}
          open={sidebarOpen}
          onClose={() => (isMobile ? setDrawerOpen(false) : setSidebarPref('closed'))}
        />
        <div className="workspace">
          {isMobile ? (
            <MobileTopBar onOpenDrawer={() => setDrawerOpen(true)} drawerOpen={drawerOpen} />
          ) : (
            <Tabs tabs={tabs} activeKey={isEmpty ? '' : meta.key} onSelect={selectTab} onClose={closeTab} />
          )}
          <div className="workspace-body">
            <main className="main" aria-label={isEmpty ? 'Editor' : meta.tabLabel}>
              {!isMobile && <ViewHeader />}
              <EditorContainer />
              <ReadingProgress />
            </main>
            {showInlinePanel && <RightPanel mode="inline" />}
          </div>
          {isMobile ? <MobileBottomBar /> : <StatusBar />}
        </div>
      </div>
      {showSheet && <RightPanel mode={isMobile ? 'sheet' : 'drawer'} onClose={() => setSheetOpen(false)} />}
      <CommandPalette isOpen={paletteOpen} onOpenChange={setPaletteOpen} recent={tabs} />
      <Shortcuts open={shortcutsOpen} onOpenChange={setShortcutsOpen} openPalette={openPalette} />
      <HoverPreview />
      <PointerFx />
      <Toaster />
      <div className="visually-hidden" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>
    </ShellContext.Provider>
  )
}

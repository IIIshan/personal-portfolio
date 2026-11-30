import { createContext, useContext } from 'react'
import type { RefObject } from 'react'
import type { Theme } from '../hooks/useTheme'
import type { View, ViewMeta } from '../vault/routes'

export interface Shell {
  view: View
  meta: ViewMeta
  /** All tabs were closed: the editor shows "No file is open". */
  isEmpty: boolean
  theme: Theme
  toggleTheme: () => void
  openPalette: () => void
  /** The keyboard-shortcuts dialog (also on `?`). */
  openShortcuts: () => void
  isMobile: boolean
  /** ≥1024px: inline sidebar territory; the ribbon is not rendered here. */
  isDesktop: boolean
  isWide: boolean
  sidebarOpen: boolean
  toggleSidebar: () => void
  /** Inline right panel (≥1200px) is wanted for this view. */
  panelOpen: boolean
  /** The panel is actually docked beside the note right now (≥1200px, open, view has one). */
  panelDocked: boolean
  togglePanel: () => void
  /** Right panel as drawer (tablet) / bottom sheet (phone). */
  sheetOpen: boolean
  setSheetOpen: (open: boolean) => void
  /** Show outline/backlinks wherever they live at this width. */
  showInfo: () => void
  canGoBack: boolean
  canGoForward: boolean
  scrollRef: RefObject<HTMLDivElement>
  /** Scroll the editor to an element id and record it in the URL hash. */
  scrollToId: (id: string) => void
}

export const ShellContext = createContext<Shell | null>(null)

export function useShell(): Shell {
  const ctx = useContext(ShellContext)
  if (!ctx) throw new Error('useShell must be used inside <ShellContext.Provider>')
  return ctx
}

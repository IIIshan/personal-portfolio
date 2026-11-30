// Keyboard shortcuts — one table feeds the key handler, the which-key hint,
// the shortcuts dialog, ribbon tooltips and the quick switcher's kbd hints.
import { SHORTCUT_LABEL } from '../shell/platform'

export interface GoShortcut {
  key: string
  label: string
  path: string
}

/** `g` then a letter, vim-style: go to a place in the vault. */
export const GO: GoShortcut[] = [
  { key: 'h', label: 'profile', path: '/' },
  { key: 's', label: 'tech_stack', path: '/stack' },
  { key: 'p', label: 'projects', path: '/projects' },
  { key: 'b', label: 'blog', path: '/blog' },
  { key: 'g', label: 'graph view', path: '/graph' },
  { key: 't', label: 'tags', path: '/tags' },
]

export const goKeys = (path: string): string[] | null => {
  const g = GO.find((s) => s.path === path)
  return g ? ['G', g.key.toUpperCase()] : null
}

export interface ShortcutRow {
  keys: string[]
  label: string
}

export const SHORTCUT_GROUPS: { title: string; rows: ShortcutRow[] }[] = [
  {
    title: 'Anywhere',
    rows: [
      { keys: [SHORTCUT_LABEL], label: 'Quick switcher' },
      { keys: ['/'], label: 'Quick switcher' },
      { keys: ['?'], label: 'This list' },
      { keys: ['Esc'], label: 'Close a dialog or preview' },
    ],
  },
  {
    title: 'Go to',
    rows: GO.map((g) => ({ keys: ['G', g.key.toUpperCase()], label: g.label })),
  },
  {
    title: 'In a note',
    rows: [
      { keys: ['↑', '↓'], label: 'Scroll' },
      { keys: ['Space'], label: 'Page down' },
      { keys: ['Home', 'End'], label: 'Top / bottom' },
    ],
  },
  {
    title: 'Tabs',
    rows: [
      { keys: ['←', '→'], label: 'Previous / next tab' },
      { keys: ['Del'], label: 'Close tab' },
    ],
  },
]

// ─────────────────────────────────────────────────────────────────────────────
// ICON REGISTRY — the one place the UI gets icons from.
//
//   <Icon name="folder" size={16} />
//
// * Lucide (the set Obsidian itself ships) for every UI glyph, including
//   Obsidian's own callout and property-type choices.
// * Tabler for the contact marks Lucide 1.x doesn't carry: real GitHub and
//   LinkedIn brand glyphs plus a mail glyph drawn to the same outline style,
//   so the three contact icons always match each other.
// * Four UI sizes (14 meta · 16 chrome · 18 ribbon · 20 phone bars) plus 28 for
//   the boot glyph, and a
//   constant 1.5px line at every size (Lucide absoluteStrokeWidth; Tabler's
//   stroke is scaled to the same rendered width).
// Icons are decorative: always aria-hidden; the control provides the name.
// ─────────────────────────────────────────────────────────────────────────────

import {
  UserRound, Layers, Folder, FolderOpen, FileCode2, FileText, ChevronRight, ChevronDown, ArrowLeft,
  ArrowRight, PanelLeft, PanelRight, Search, GitFork, Hash, Tags, Sun, Moon, Menu, X, List, Link,
  ArrowUpRight, Copy, Check, RefreshCw, Gem, ChevronsDownUp, ChevronsUpDown, Clock, CodeXml, Text,
  Binary, Calendar, CircleDot, CornerLeftUp, AtSign, Heading, SquareTerminal, ClipboardList, Info,
  Flame, Pencil, TriangleAlert, Quote, ArrowUp, Keyboard, Shuffle, Unlink, Settings2, Plus, Minus, Scan,
  Play, LayoutDashboard, ArrowDown, Package,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { IconBrandGithub, IconBrandLinkedin, IconMail } from '@tabler/icons-react'
import type { TablerIcon } from '@tabler/icons-react'

const LUCIDE = {
  // notes, folders, navigation
  user: UserRound,
  layers: Layers,
  folder: Folder,
  'folder-open': FolderOpen,
  'file-code': FileCode2,
  'file-text': FileText,
  'chevron-right': ChevronRight,
  'chevron-down': ChevronDown,
  'arrow-left': ArrowLeft,
  'arrow-right': ArrowRight,
  'arrow-up': ArrowUp,
  'sidebar-left': PanelLeft,
  'sidebar-right': PanelRight,
  search: Search,
  graph: GitFork,
  hash: Hash,
  tags: Tags,
  sun: Sun,
  moon: Moon,
  menu: Menu,
  close: X,
  list: List,
  link: Link,
  external: ArrowUpRight,
  copy: Copy,
  check: Check,
  refresh: RefreshCw,
  vault: Gem,
  'collapse-all': ChevronsDownUp,
  'expand-all': ChevronsUpDown,
  clock: Clock,
  code: CodeXml,
  heading: Heading,
  command: SquareTerminal,
  keyboard: Keyboard,
  shuffle: Shuffle,
  unlink: Unlink,
  // graph + canvas controls
  settings: Settings2,
  'zoom-in': Plus,
  'zoom-out': Minus,
  fit: Scan,
  play: Play,
  canvas: LayoutDashboard,
  package: Package,
  'arrow-down': ArrowDown,
  // Obsidian property types
  'prop-text': Text,
  'prop-number': Binary,
  'prop-date': Calendar,
  'prop-tags': Tags,
  'prop-link': Link,
  'prop-up': CornerLeftUp,
  'prop-status': CircleDot,
  'prop-contact': AtSign,
  // Obsidian callouts (its default icon per type)
  'callout-abstract': ClipboardList,
  'callout-info': Info,
  'callout-tip': Flame,
  'callout-example': List,
  'callout-note': Pencil,
  'callout-warning': TriangleAlert,
  'callout-quote': Quote,
} satisfies Record<string, LucideIcon>

const CONTACT = {
  github: IconBrandGithub,
  linkedin: IconBrandLinkedin,
  mail: IconMail,
} satisfies Record<string, TablerIcon>

export type IconName = keyof typeof LUCIDE | keyof typeof CONTACT
/** 28 is the display size: the boot screen's vault glyph only. */
export type IconSize = 14 | 16 | 18 | 20 | 28

/** Rendered line weight in CSS px, identical at every size. */
const STROKE_PX = 1.5

interface IconProps {
  name: IconName
  size?: IconSize
  className?: string
}

export function Icon({ name, size = 16, className }: IconProps) {
  const cls = className ? `ic ic--${name} ${className}` : `ic ic--${name}`
  if (name in CONTACT) {
    const T = CONTACT[name as keyof typeof CONTACT]
    return <T size={size} stroke={(STROKE_PX * 24) / size} className={cls} aria-hidden="true" focusable="false" />
  }
  const L = LUCIDE[name as keyof typeof LUCIDE]
  return <L size={size} strokeWidth={STROKE_PX} absoluteStrokeWidth className={cls} aria-hidden="true" focusable="false" />
}

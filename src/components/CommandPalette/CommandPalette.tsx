import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { NOTE_LIST, NOTES, TAG_LIST } from '../../vault/notes'
import { useShell } from '../../shell/ShellContext'
import { MOBILE_MQ, useMediaQuery } from '../../hooks/useMediaQuery'
import { fuzzyMatch } from './fuzzy'
import { Icon } from '../icons'
import type { IconName } from '../icons'
import { CONTACTS } from '../../vault/contact'
import { contactIcon } from '../Contact/Contact'
import type { Tab } from '../Workspace/Tabs'
import { FINE_POINTER_MQ } from '../../hooks/useMediaQuery'
import { goKeys } from '../../motion/keymap'
import { Keys } from '../../motion/Shortcuts'
import { toast } from '../../motion/toast'
import { markSwitcherSeen } from '../../motion/useFirstVisitHint'
import './CommandPalette.css'

type Kind = 'recent' | 'note' | 'view' | 'command' | 'contact' | 'tag' | 'heading' | 'more'

const RECENT_MAX = 4

interface Item {
  id: string
  kind: Kind
  label: string
  /** Right-hand context: folder, parent note, shortcut… (also searchable). */
  detail: string
  tone: string
  icon: IconName
  /** Keyboard shortcut that does the same thing (right-aligned hint). */
  keys?: string[]
  run: () => void
}

interface Ranked {
  item: Item
  score: number
  positions: number[]
}

const KIND_WEIGHT: Record<Kind, number> = { recent: 6, note: 6, view: 5, command: 4, contact: 4, tag: 3, heading: 0, more: 0 }
/** Headings shown per note before a "show N more" row. */
const HEADINGS_PER_NOTE = 5
const KIND_LABEL: Record<Kind, string> = {
  recent: 'Recent',
  note: 'Notes',
  view: 'Views',
  command: 'Commands',
  contact: 'Contact',
  tag: 'Tags',
  heading: 'Headings',
  more: 'Headings',
}
const MAX_RESULTS = 40

function rank(query: string, item: Item): Ranked | null {
  const onLabel = fuzzyMatch(query, item.label)
  const combined = fuzzyMatch(query, `${item.detail} ${item.label}`)
  if (!onLabel && !combined) return null
  if (onLabel && (!combined || onLabel.score >= combined.score)) {
    return { item, score: onLabel.score + KIND_WEIGHT[item.kind], positions: onLabel.positions }
  }
  const offset = item.detail.length + 1
  return {
    item,
    score: combined!.score + KIND_WEIGHT[item.kind],
    positions: combined!.positions.filter((p) => p >= offset).map((p) => p - offset),
  }
}

function Highlighted({ text, positions }: { text: string; positions: number[] }) {
  if (positions.length === 0) return <>{text}</>
  const hit = new Set(positions)
  const out: ReactNode[] = []
  let run = ''
  let runHit = hit.has(0)
  for (let i = 0; i < text.length; i++) {
    const h = hit.has(i)
    if (h !== runHit) {
      out.push(runHit ? <mark key={i}>{run}</mark> : run)
      run = ''
      runHit = h
    }
    run += text[i]
  }
  out.push(runHit ? <mark key="end">{run}</mark> : run)
  return <>{out}</>
}

interface Props {
  isOpen: boolean
  onOpenChange: (open: boolean) => void
  /** Open tabs (LRU clock in usedAt): the empty query shows the recent ones first. */
  recent?: Tab[]
}

const noteIcon = (n: { type: string }): IconName =>
  n.type === 'folder' ? 'folder' : n.type === 'project' ? 'file-code' : n.type === 'profile' ? 'user' : n.type === 'stack' ? 'layers' : 'file-text'

function copyText(text: string): Promise<boolean> {
  return navigator.clipboard.writeText(text).then(
    () => true,
    () => false
  )
}

export default function CommandPalette({ isOpen, onOpenChange, recent = [] }: Props) {
  const navigate = useNavigate()
  const { theme, toggleTheme, toggleSidebar, isWide, togglePanel, showInfo, meta, openShortcuts } = useShell()
  const phone = useMediaQuery(MOBILE_MQ)
  const finePointer = useMediaQuery(FINE_POINTER_MQ)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  /** The note whose heading matches are all shown (its "show N more" was chosen). */
  const [expandedNote, setExpandedNote] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const returnFocus = useRef<HTMLElement | null>(null)

  // ⌘K / Ctrl+K toggles from anywhere (a chord, so it never eats typing).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && !e.altKey && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        onOpenChange(!isOpen)
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [isOpen, onOpenChange])

  useEffect(() => {
    if (isOpen) {
      markSwitcherSeen()
      returnFocus.current = document.activeElement as HTMLElement | null
      setQuery('')
      setActive(0)
      setExpandedNote(null)
      requestAnimationFrame(() => inputRef.current?.focus())
    } else if (returnFocus.current) {
      const el = returnFocus.current
      returnFocus.current = null
      if (document.contains(el)) el.focus({ preventScroll: true })
    }
  }, [isOpen])

  const items = useMemo<Item[]>(() => {
    const go = (path: string) => () => navigate(path)
    const notes: Item[] = NOTE_LIST.map((n) => ({
      id: `note:${n.id}`,
      kind: 'note',
      label: n.type === 'folder' ? `${n.file}/` : n.file,
      detail: n.folder ? `${n.folder}/` : 'root',
      tone: n.section,
      icon: noteIcon(n),
      keys: goKeys(n.path) ?? undefined,
      run: go(n.path),
    }))
    const views: Item[] = [
      { id: 'view:graph', kind: 'view', label: 'Graph view', detail: 'view', tone: 'neutral', icon: 'graph', keys: goKeys('/graph') ?? undefined, run: go('/graph') },
      { id: 'view:tags', kind: 'view', label: 'All tags', detail: 'view', tone: 'tag', icon: 'tags', keys: goKeys('/tags') ?? undefined, run: go('/tags') },
    ]
    const commands: Item[] = [
      {
        id: 'cmd:theme',
        kind: 'command',
        label: `Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`,
        detail: 'appearance',
        tone: 'neutral',
        icon: theme === 'dark' ? 'sun' : 'moon',
        run: toggleTheme,
      },
      { id: 'cmd:files', kind: 'command', label: 'Toggle file explorer', detail: 'layout', tone: 'neutral', icon: 'sidebar-left', run: toggleSidebar },
      {
        id: 'cmd:random',
        kind: 'command',
        label: 'Open random note',
        detail: 'navigate',
        tone: 'neutral',
        icon: 'shuffle',
        run: () => {
          const pool = NOTE_LIST.filter((n) => n.type !== 'folder' && n.path !== meta.path)
          const pick = pool[Math.floor(Math.random() * pool.length)]
          if (pick) navigate(pick.path)
        },
      },
    ]
    if (finePointer) {
      commands.push({
        id: 'cmd:shortcuts',
        kind: 'command',
        label: 'Show keyboard shortcuts',
        detail: 'help',
        tone: 'neutral',
        icon: 'keyboard',
        keys: ['?'],
        run: openShortcuts,
      })
    }
    if (meta.hasPanel) {
      commands.push({
        id: 'cmd:outline',
        kind: 'command',
        label: isWide ? 'Toggle outline panel' : 'Show outline and backlinks',
        detail: 'layout',
        tone: 'neutral',
        icon: isWide ? 'sidebar-right' : 'list',
        run: isWide ? togglePanel : showInfo,
      })
    }
    const tags: Item[] = TAG_LIST.map((t) => ({
      id: `tag:${t.tag}`,
      kind: 'tag',
      label: `#${t.tag}`,
      detail: t.count === 1 ? '1 note' : `${t.count} notes`,
      tone: 'tag',
      icon: 'hash',
      run: go(`/tags/${t.tag}`),
    }))
    // Reach the owner from the keyboard: same links as the profile's contact row.
    const contacts: Item[] = CONTACTS.map((c) => ({
      id: `contact:${c.kind}`,
      kind: 'contact',
      label: c.kind === 'mail' ? `Email ${c.handle}` : `Open ${c.service} — ${c.handle}`,
      detail: c.kind === 'mail' ? 'mail' : c.label.split('/')[0],
      tone: 'stack',
      icon: contactIcon(c),
      run: () => {
        if (c.external) window.open(c.url, '_blank', 'noopener,noreferrer')
        else window.location.href = c.url
      },
    }))
    // No mail app on this machine? Copying the address always works.
    const mail = CONTACTS.find((c) => c.kind === 'mail')
    if (mail) {
      const address = mail.url.replace(/^mailto:/i, '').split('?')[0]
      contacts.push({
        id: 'contact:copy-mail',
        kind: 'contact',
        label: `Copy email address — ${mail.handle}`,
        detail: 'clipboard',
        tone: 'stack',
        icon: 'copy',
        run: () => {
          copyText(address).then((ok) => ok && toast('Email address copied', 'mail'))
        },
      })
    }
    const headings: Item[] = NOTE_LIST.flatMap((n) =>
      n.headings.map((h) => ({
        id: `h:${n.id}#${h.id}`,
        kind: 'heading' as const,
        label: h.text,
        detail: NOTES.get(n.id)?.file ?? n.id,
        tone: n.section,
        icon: 'heading' as const,
        run: go(`${n.path}#${h.id}`),
      }))
    )
    return [...notes, ...views, ...commands, ...contacts, ...tags, ...headings]
  }, [navigate, theme, toggleTheme, toggleSidebar, isWide, togglePanel, showInfo, meta.hasPanel, meta.path, finePointer, openShortcuts])

  // Recent: open tabs by last visit, minus the note you're on (Obsidian's quick switcher order).
  const recentItems = useMemo<Item[]>(() => {
    return [...recent]
      .filter((t) => t.key !== meta.key)
      .sort((a, b) => b.usedAt - a.usedAt)
      .slice(0, RECENT_MAX)
      .map((t) => {
        const n = NOTE_LIST.find((x) => x.path === t.path)
        const icon: IconName = n ? noteIcon(n) : t.path === '/graph' ? 'graph' : t.path === '/tags' ? 'tags' : 'hash'
        return {
          id: `recent:${t.key}`,
          kind: 'recent' as const,
          label: n ? (n.type === 'folder' ? `${n.file}/` : n.file) : t.label,
          detail: n ? (n.folder ? `${n.folder}/` : 'root') : 'view',
          tone: t.tone,
          icon,
          run: () => navigate(t.path),
        }
      })
  }, [recent, meta.key, navigate])

  const ranked = useMemo<Ranked[]>(() => {
    const q = query.trim()
    if (!q) {
      const recentLabels = new Set(recentItems.map((r) => r.label))
      return [
        ...recentItems,
        ...items.filter(
          (i) =>
            (i.kind === 'note' && !recentLabels.has(i.label)) || i.kind === 'view' || i.kind === 'command' || i.kind === 'contact'
        ),
      ].map((item) => ({ item, score: 0, positions: [] }))
    }
    return items
      .map((i) => rank(q, i))
      .filter((r): r is Ranked => r !== null)
      .sort((a, b) => b.score - a.score)
      .slice(0, MAX_RESULTS)
  }, [items, query, recentItems])

  // Heading matches gather under their note (best-matching note first), at
  // most five each, so "dock" shows the note, then a short indented list.
  const results = useMemo<Ranked[]>(() => {
    if (!query.trim()) return ranked
    const out = ranked.filter((r) => r.item.kind !== 'heading')
    const byNote = new Map<string, Ranked[]>()
    for (const r of ranked) {
      if (r.item.kind !== 'heading') continue
      const list = byNote.get(r.item.detail)
      if (list) list.push(r)
      else byNote.set(r.item.detail, [r])
    }
    for (const [file, hs] of byNote) {
      const cap = expandedNote === file ? hs.length : HEADINGS_PER_NOTE
      out.push(...hs.slice(0, cap))
      if (hs.length > cap)
        out.push({
          item: {
            id: `more:${file}`,
            kind: 'more',
            label: `show ${hs.length - cap} more in ${file}`,
            detail: file,
            tone: hs[0].item.tone,
            icon: 'chevron-down',
            run: () => setExpandedNote(file),
          },
          score: 0,
          positions: [],
        })
    }
    return out
  }, [ranked, query, expandedNote])

  useEffect(() => {
    listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' })
  }, [active, results])

  const choose = useCallback(
    (r: Ranked | undefined) => {
      if (!r) return
      if (r.item.kind === 'more') {
        r.item.run() // expands in place; the palette stays open
        return
      }
      onOpenChange(false)
      // Run after the dialog unmounts so focus restoration doesn't fight navigation.
      requestAnimationFrame(() => r.item.run())
    },
    [onOpenChange]
  )

  if (!isOpen) return null

  const onKeyDown = (e: React.KeyboardEvent) => {
    const n = Math.max(results.length, 1)
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault()
        setActive((i) => (i + 1) % n)
        break
      case 'ArrowUp':
        e.preventDefault()
        setActive((i) => (i - 1 + n) % n)
        break
      case 'Home':
        if (e.ctrlKey || !query) {
          e.preventDefault()
          setActive(0)
        }
        break
      case 'End':
        if (e.ctrlKey || !query) {
          e.preventDefault()
          setActive(results.length - 1)
        }
        break
      case 'Enter':
        e.preventDefault()
        choose(results[active])
        break
      case 'Tab':
        // Modal: focus stays in the input; Tab / Shift+Tab move the highlight
        // (never open anything — Enter does that).
        e.preventDefault()
        setActive((i) => (e.shiftKey ? (i - 1 + n) % n : (i + 1) % n))
        break
      case 'Escape':
        e.preventDefault()
        e.stopPropagation()
        onOpenChange(false)
        break
    }
  }

  let lastGroup: Kind | null = null
  let lastNote: string | null = null
  const grouped = !query.trim()

  return (
    <div className="cp-backdrop" onMouseDown={() => onOpenChange(false)}>
      <div
        className="cp"
        role="dialog"
        aria-modal="true"
        aria-label="Quick switcher"
        onMouseDown={(e) => {
          e.stopPropagation()
          // Keep focus in the input when clicking anywhere else in the dialog.
          if (e.target !== inputRef.current) e.preventDefault()
        }}
        onKeyDown={(e) => {
          // Focus never leaves the dialog: Tab from anywhere returns to the input.
          if (e.key === 'Tab' && e.target !== inputRef.current) {
            e.preventDefault()
            inputRef.current?.focus()
          } else if (e.key === 'Escape' && e.target !== inputRef.current) {
            e.preventDefault()
            onOpenChange(false)
          }
        }}
      >
        <div className={`cp-input-row tone-${results[active]?.item.tone ?? 'neutral'}`}>
          <Icon name="search" size={16} />
          <input
            ref={inputRef}
            className="cp-input"
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-controls="cp-listbox"
            aria-autocomplete="list"
            aria-activedescendant={results[active] ? `cp-opt-${active}` : undefined}
            placeholder={phone ? 'Search notes, headings, #tags' : 'Find a note, heading, #tag or command…'}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setActive(0)
            }}
            onKeyDown={onKeyDown}
            aria-label="Search the vault"
            autoComplete="off"
            spellCheck={false}
          />
          {/* Touch screens have no Esc key: a real way out. */}
          <button type="button" className="cp-cancel" onClick={() => onOpenChange(false)}>
            Cancel
          </button>
        </div>
        <div className={`cp-list${grouped ? " is-fresh" : ""}`} id="cp-listbox" role="listbox" ref={listRef} aria-label="Results">
          {results.length === 0 ? (
            <div className="cp-empty" role="presentation">
              No matches. Try a file name, a heading or a #tag.
            </div>
          ) : (
            results.map((r, i) => {
              const header = grouped && r.item.kind !== lastGroup ? KIND_LABEL[r.item.kind] : null
              lastGroup = r.item.kind
              const sub = r.item.kind === 'heading' || r.item.kind === 'more'
              const noteHeader = sub && r.item.detail !== lastNote ? r.item.detail : null
              lastNote = sub ? r.item.detail : null
              return (
                <div key={r.item.id} role="presentation">
                  {header && (
                    <div className="cp-group" role="presentation">
                      {header}
                    </div>
                  )}
                  {noteHeader && (
                    <div className={`cp-subgroup tone-${r.item.tone}`} role="presentation">
                      <Icon name="file-text" size={14} />
                      <span>{noteHeader}</span>
                    </div>
                  )}
                  <div
                    id={`cp-opt-${i}`}
                    role="option"
                    aria-selected={i === active}
                    className={`cp-item tone-${r.item.tone}${sub ? ' cp-item--sub' : ''}${r.item.kind === 'more' ? ' cp-item--more' : ''}`}
                    onClick={() => choose(r)}
                    onMouseMove={() => i !== active && setActive(i)}
                  >
                    <span className={`cp-kind cp-kind--${r.item.kind}`} aria-hidden="true">
                      <Icon name={r.item.icon} size={14} />
                    </span>
                    <span className="cp-label">
                      <Highlighted text={r.item.label} positions={r.positions} />
                    </span>
                    {!sub && <span className="cp-detail">{r.item.detail}</span>}
                    {r.item.kind === 'heading' && <span className="visually-hidden">, in {r.item.detail}</span>}
                    {r.item.keys && <Keys keys={r.item.keys} className="cp-kbd" />}
                  </div>
                </div>
              )
            })
          )}
        </div>
        <div className="cp-footer" aria-hidden="true">
          <span>
            <kbd>↑↓</kbd> navigate
          </span>
          <span>
            <kbd>↵</kbd> open
          </span>
          <span>
            <kbd>⇥</kbd> next
          </span>
          <span>
            <kbd>esc</kbd> close
          </span>
        </div>
      </div>
    </div>
  )
}

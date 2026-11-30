import { useEffect, useId, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { VAULT_TITLE } from '../../data/content'
import { NOTE_LIST, VAULT, ALL_LINKS } from '../../vault/notes'
import { plural } from '../../vault/slug'
import { useShell } from '../../shell/ShellContext'
import { FINE_POINTER_MQ, useMediaQuery } from '../../hooks/useMediaQuery'
import { Icon } from '../icons'
import type { IconName } from '../icons'

interface MenuItem {
  id: string
  label: string
  icon: IconName
  hint?: string
  run: () => void
}

/**
 * Obsidian 1.x vault profile (NH4): glyph, vault name and size at the foot of
 * the file explorer; it opens a small menu (theme, shortcuts, random note).
 */
export default function VaultMenu({ onNavigate }: { onNavigate: () => void }) {
  const { theme, toggleTheme, openShortcuts, meta } = useShell()
  const navigate = useNavigate()
  const fine = useMediaQuery(FINE_POINTER_MQ)
  const [open, setOpen] = useState(false)
  const btnRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const menuId = useId()

  const items: MenuItem[] = [
    {
      id: 'theme',
      label: `Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`,
      icon: theme === 'dark' ? 'sun' : 'moon',
      run: toggleTheme,
    },
    {
      id: 'random',
      label: 'Open random note',
      icon: 'shuffle',
      run: () => {
        const pool = NOTE_LIST.filter((n) => n.type !== 'folder' && n.path !== meta.path)
        const pick = pool[Math.floor(Math.random() * pool.length)]
        if (pick) {
          onNavigate()
          navigate(pick.path)
        }
      },
    },
    ...(fine ? [{ id: 'keys', label: 'Keyboard shortcuts', icon: 'keyboard' as const, hint: '?', run: openShortcuts }] : []),
  ]

  const close = (refocus = true) => {
    setOpen(false)
    if (refocus) btnRef.current?.focus({ preventScroll: true })
  }

  // Focus the first item on open; outside clicks close.
  useEffect(() => {
    if (!open) return
    menuRef.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus()
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node
      if (!menuRef.current?.contains(t) && !btnRef.current?.contains(t)) setOpen(false)
    }
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [open])

  const onMenuKey = (e: React.KeyboardEvent) => {
    const els = [...(menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])]
    const i = els.indexOf(document.activeElement as HTMLElement)
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      const n = els.length
      els[(i + (e.key === 'ArrowDown' ? 1 : -1) + n) % n]?.focus()
    } else if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault()
      els[e.key === 'Home' ? 0 : els.length - 1]?.focus()
    } else if (e.key === 'Escape') {
      e.preventDefault()
      e.stopPropagation()
      close()
    } else if (e.key === 'Tab') {
      setOpen(false)
    }
  }

  return (
    <div className="vault-menu-wrap">
      <button
        ref={btnRef}
        type="button"
        className={`vault-switch${open ? ' is-open' : ''}`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((o) => !o)}
      >
        <span className="vault-glyph" data-vault-glyph>
          <Icon name="vault" size={16} />
        </span>
        <span className="vault-text">
          <span className="vault-title">{VAULT_TITLE}</span>
          <span className="vault-stats">
            {plural(VAULT.notes, 'note')}
            <span className="vault-stats-tags"> · {plural(VAULT.tags, 'tag')}</span>
          </span>
        </span>
      </button>
      {open && (
        <div ref={menuRef} id={menuId} className="vault-menu" role="menu" aria-label="Vault" onKeyDown={onMenuKey}>
          <div className="vault-menu-head" role="presentation">
            {plural(VAULT.notes, 'note')} · {plural(ALL_LINKS.length, 'link')} · {plural(VAULT.tags, 'tag')}
          </div>
          {items.map((it) => (
            <button
              key={it.id}
              type="button"
              role="menuitem"
              tabIndex={-1}
              className="vault-menu-item"
              onClick={() => {
                close(false)
                it.run()
              }}
            >
              <Icon name={it.icon} size={14} />
              <span>{it.label}</span>
              {it.hint && <kbd className="kbd-seq">{it.hint}</kbd>}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

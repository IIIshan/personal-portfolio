import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { NOTES, VAULT } from '../../vault/notes'
import type { Note } from '../../vault/notes'
import { BIO, FRONTMATTER } from '../../data/content'
import { plural } from '../../vault/slug'
import { IS_APPLE } from '../../shell/platform'
import { FINE_POINTER_MQ } from '../../hooks/useMediaQuery'
import { notePath } from '../Workspace/Editor/NoteCard'
import { ContactLine } from '../Contact/Contact'
import './HoverPreview.css'

interface Target {
  id: string
  anchor: string | null
  rect: DOMRect
}

const SHOW_DELAY = 350
const HIDE_DELAY = 120

const fm = (key: string) => FRONTMATTER.find((f) => f.key === key)?.value

/** The note's "properties" in one line, as Obsidian's preview shows the frontmatter. */
function propsLine(note: Note): string[] {
  switch (note.type) {
    case 'post':
      return [note.post.date, note.readingTime]
    case 'project':
      return [note.project.status, note.project.meta]
    case 'profile':
      return [fm('role'), fm('location')].filter((v): v is string => !!v)
    case 'stack':
      return [plural(VAULT.groups, 'group'), plural(VAULT.tools, 'tool')]
    case 'folder':
      return [plural(note.children.length, 'note')]
  }
}

/** The note's real first section: a post's opening callout, the bio, or the description. */
function firstSection(note: Note): { label?: string; text: string } {
  if (note.type === 'post') {
    const c = note.post.body.find((b) => b.type === 'callout')
    if (c && c.type === 'callout') return { label: c.label, text: c.text }
  }
  if (note.type === 'profile') return { text: BIO }
  return { text: note.description }
}

/**
 * Obsidian "page preview": hovering a [[wikilink]] (or any element carrying
 * data-preview) with a real mouse shows a card for the target note. Never on
 * touch. Purely supplementary — everything shown is on the note itself.
 */
export default function HoverPreview() {
  const [target, setTarget] = useState<Target | null>(null)
  const [pos, setPos] = useState<{ left: number; top: number; origin: string } | null>(null)
  const cardRef = useRef<HTMLDivElement>(null)
  const location = useLocation()

  useEffect(() => setTarget(null), [location.key])

  useEffect(() => {
    const mq = window.matchMedia(FINE_POINTER_MQ)
    let showTimer = 0
    let hideTimer = 0
    let current: Element | null = null

    const over = (e: MouseEvent) => {
      if (!mq.matches) return
      const el = (e.target as Element | null)?.closest?.('[data-preview]')
      if (!el || el === current) return
      current = el
      window.clearTimeout(hideTimer)
      window.clearTimeout(showTimer)
      showTimer = window.setTimeout(() => {
        const id = el.getAttribute('data-preview')
        if (!id || !NOTES.has(id) || !document.contains(el)) return
        setTarget({ id, anchor: el.getAttribute('data-preview-anchor'), rect: el.getBoundingClientRect() })
      }, SHOW_DELAY)
    }
    const out = (e: MouseEvent) => {
      const el = (e.target as Element | null)?.closest?.('[data-preview]')
      if (!el) return
      const to = (e.relatedTarget as Element | null)?.closest?.('[data-preview]')
      if (to === el) return
      current = null
      window.clearTimeout(showTimer)
      hideTimer = window.setTimeout(() => setTarget(null), HIDE_DELAY)
    }
    const hideNow = () => {
      window.clearTimeout(showTimer)
      current = null
      setTarget(null)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') hideNow()
    }

    document.addEventListener('mouseover', over)
    document.addEventListener('mouseout', out)
    document.addEventListener('pointerdown', hideNow)
    document.addEventListener('scroll', hideNow, true)
    document.addEventListener('keydown', onKey)
    return () => {
      window.clearTimeout(showTimer)
      window.clearTimeout(hideTimer)
      document.removeEventListener('mouseover', over)
      document.removeEventListener('mouseout', out)
      document.removeEventListener('pointerdown', hideNow)
      document.removeEventListener('scroll', hideNow, true)
      document.removeEventListener('keydown', onKey)
    }
  }, [])

  // Measure, then place below the link (or above when there's no room).
  useLayoutEffect(() => {
    if (!target || !cardRef.current) {
      setPos(null)
      return
    }
    const card = cardRef.current.getBoundingClientRect()
    const gap = 10
    const vw = window.innerWidth
    const vh = window.innerHeight
    let top = target.rect.bottom + gap
    let above = false
    if (top + card.height > vh - 12) {
      top = Math.max(12, target.rect.top - gap - card.height)
      above = true
    }
    const left = Math.min(Math.max(12, target.rect.left), vw - card.width - 12)
    // Grow out of the link (scale origin at the link's centre on the near edge).
    const ox = Math.round(Math.min(card.width, Math.max(0, target.rect.left + target.rect.width / 2 - left)))
    setPos({ left, top, origin: `${ox}px ${above ? '100%' : '0'}` })
  }, [target])

  if (!target) return null
  const note = NOTES.get(target.id)
  if (!note) return null
  const heading = target.anchor ? note.headings.find((h) => h.id === target.anchor) : undefined
  const props = propsLine(note)
  const first = firstSection(note)
  const children =
    note.type === 'folder' ? note.children.map((id) => NOTES.get(id)).filter((n): n is Note => !!n) : []

  return (
    <div
      ref={cardRef}
      className={`hover-preview tone-${note.section}${pos ? ' is-placed' : ''}`}
      style={pos ? { left: pos.left, top: pos.top, transformOrigin: pos.origin } : { left: -9999, top: 0 }}
      aria-hidden="true"
    >
      <div className="hp-path">
        {notePath(note)}
        {heading && <span className="hp-anchor"> › {heading.text}</span>}
      </div>
      <div className="hp-title">{note.h1}</div>
      {props.length > 0 && (
        <div className="hp-props">
          {props.map((p, i) => (
            <span key={i}>{p}</span>
          ))}
        </div>
      )}
      {first.label ? (
        <div className="hp-callout">
          <div className="hp-callout-label">{first.label}</div>
          <p className="hp-desc">{first.text}</p>
        </div>
      ) : (
        <p className="hp-desc">{first.text}</p>
      )}
      {note.type === 'profile' && (
        <div className="hp-contact">
          <ContactLine />
        </div>
      )}
      {children.length > 0 && (
        <ul className="hp-children">
          {children.slice(0, 4).map((c) => (
            <li key={c.id}>{c.file}</li>
          ))}
        </ul>
      )}
      {note.tags.length > 0 && (
        <div className="hp-foot">
          <span className="hp-tags">
            {note.tags.slice(0, 5).map((t) => (
              <span key={t}>#{t}</span>
            ))}
          </span>
        </div>
      )}
      <div className="hp-hint">{IS_APPLE ? '⌘' : 'Ctrl'}-click to open in a new browser tab</div>
    </div>
  )
}

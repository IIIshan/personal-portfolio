import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { Note } from '../../../vault/notes'
import { NOTES, VAULT } from '../../../vault/notes'
import { plural } from '../../../vault/slug'
import { TagRow } from './TagPill'
import './NoteCard.css'

/** One-line meta for a note: version/status, date · reading time, counts. */
export function noteBadge(note: Note): string {
  switch (note.type) {
    case 'project':
      return note.project.status
    case 'post':
      return `${note.post.date} · ${note.readingTime}`
    case 'folder':
      return plural(note.children.length, 'note')
    case 'stack':
      return `${plural(VAULT.groups, 'group')} · ${plural(VAULT.tools, 'tool')}`
    case 'profile':
      return 'home'
  }
}

export function notePath(note: Note): string {
  const folder = note.folder ? NOTES.get(note.folder) : null
  return folder ? `${folder.file}/${note.file}` : note.file
}

interface NoteCardProps {
  note: Note
  /** Heading id (folder notes use child ids so the outline can jump to cards). */
  headingId?: string
  highlightTag?: string
  extra?: ReactNode
  /** Heading level of the card title inside the page outline (default h2). */
  level?: 2 | 3
}

/** Listing card used by folder notes and tag views. The title link covers the card. */
export default function NoteCard({ note, headingId, highlightTag, extra, level = 2 }: NoteCardProps) {
  const Title = level === 2 ? 'h2' : 'h3'
  return (
    <article className={`note-card tone-${note.section}`}>
      <div className="nc-meta">
        <span className="nc-path">{notePath(note)}</span>
        <span className="nc-badge">{noteBadge(note)}</span>
      </div>
      <Title className="nc-title" id={headingId}>
        <Link to={note.path} className="nc-link">
          {note.h1}
        </Link>
      </Title>
      <p className="nc-desc">{note.description}</p>
      {extra && <p className="nc-extra">{extra}</p>}
      <TagRow tags={note.tags} current={highlightTag} />
    </article>
  )
}

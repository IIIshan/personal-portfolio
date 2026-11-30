import { Link } from 'react-router-dom'
import { NOTES } from '../../../vault/notes'
import './WikiLink.css'

interface WikiLinkProps {
  /** Target note id, e.g. "tech_stack". */
  to: string
  /** Optional heading/section anchor inside the target note. */
  anchor?: string
  /** Alias text ([[target|alias]]); defaults to the note id. */
  label?: string
  className?: string
  onClick?: () => void
}

/** Obsidian [[wikilink]]: cyan text, muted brackets, hover page preview (desktop). */
export default function WikiLink({ to, anchor, label, className = '', onClick }: WikiLinkProps) {
  const note = NOTES.get(to)
  const text = label ?? to

  if (!note) {
    return (
      <span className={`wikilink wikilink--unresolved ${className}`.trim()} title="Note not found">
        <span className="wl-br" aria-hidden="true">[[</span>
        {text}
        <span className="wl-br" aria-hidden="true">]]</span>
      </span>
    )
  }

  return (
    <Link
      to={anchor ? `${note.path}#${anchor}` : note.path}
      className={`wikilink ${className}`.trim()}
      data-preview={note.id}
      data-preview-anchor={anchor}
      onClick={onClick}
    >
      <span className="wl-br" aria-hidden="true">[[</span>
      <span className="wl-text">{text}</span>
      <span className="wl-br" aria-hidden="true">]]</span>
    </Link>
  )
}

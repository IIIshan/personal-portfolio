import type { ReactNode } from 'react'
import type { Note } from '../../../vault/notes'
import Properties from './Properties'
import type { PropRow } from './Properties'
import NoteFooter from './NoteFooter'

interface NoteShellProps {
  note: Note
  props?: PropRow[]
  children: ReactNode
  className?: string
  /** Footer "Related by tag" (off when the body already shows related notes). */
  showRelated?: boolean
  /** One-line "who / where" under the title — phones only (HI8); desktop shows the full properties. */
  subtitle?: string
}

/** Inline title → properties → body → linked mentions (Obsidian reading view order). */
export default function NoteShell({ note, props, children, className = '', showRelated = true, subtitle }: NoteShellProps) {
  return (
    <article className={`note tone-${note.section} note--${note.type} ${className}`.trim()} aria-labelledby="note-title">
      <header className="note-head">
        <h1 id="note-title" className="note-title">
          {note.h1}
        </h1>
        {subtitle && <p className="note-subtitle">{subtitle}</p>}
        {props && props.length > 0 && <Properties rows={props} />}
      </header>
      <div className="note-body">{children}</div>
      <NoteFooter note={note} showRelated={showRelated} />
    </article>
  )
}

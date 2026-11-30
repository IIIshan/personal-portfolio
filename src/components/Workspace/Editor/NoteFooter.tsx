import { Link } from 'react-router-dom'
import type { Note } from '../../../vault/notes'
import { FOOTER_IDS, backlinksOf, relatedOf, siblingsOf, NOTES } from '../../../vault/notes'
import { useShell } from '../../../shell/ShellContext'
import { Icon } from '../../icons'
import WikiLink from './WikiLink'
import MentionList from './MentionList'
import { TagRow } from './TagPill'
import './NoteFooter.css'

/** "2025-12-08 · 12 min" for posts; the version/status for projects. */
function siblingMeta(n: Note): string | null {
  if (n.type === 'post') return `${n.post.date} · ${n.readingTime}`
  if (n.type === 'project') return n.project.status
  return null
}

function Sibling({ note, dir, label }: { note: Note; dir: 'prev' | 'next'; label: string }) {
  const meta = siblingMeta(note)
  return (
    <Link to={note.path} className={`sibling sibling--${dir}`} data-preview={note.id}>
      <span className="sibling-dir">
        {dir === 'prev' && <Icon name="arrow-left" size={14} />}
        {label}
        {dir === 'next' && <Icon name="arrow-right" size={14} />}
      </span>
      <span className="sibling-name">{note.file}</span>
      {meta && <span className="sibling-meta">{meta}</span>}
    </Link>
  )
}

/**
 * Footer of every note: folder neighbours, linked mentions (only when the
 * right panel isn't already showing them beside the note) and notes related
 * by shared tags.
 */
export default function NoteFooter({ note, showRelated = true }: { note: Note; showRelated?: boolean }) {
  const { panelDocked } = useShell()
  const mentions = backlinksOf(note.id)
  const related = showRelated ? relatedOf(note.id) : []
  const { prev, next } = siblingsOf(note.id)
  const folder = note.folder ? NOTES.get(note.folder) : null
  // The blog folder lists posts newest first, so its neighbours are newer/older.
  const dated = note.type === 'post'

  return (
    <footer className="note-foot">
      {(prev || next) && folder && (
        <nav className="sibling-nav" aria-label={`More in ${folder.file}`}>
          {prev ? <Sibling note={prev} dir="prev" label={dated ? 'newer' : 'previous'} /> : <span />}
          {next ? <Sibling note={next} dir="next" label={dated ? 'older' : 'next'} /> : <span />}
        </nav>
      )}

      {!panelDocked && (
        <section className="foot-section" aria-labelledby={FOOTER_IDS.mentions}>
          <h2 className="foot-title" id={FOOTER_IDS.mentions}>
            Linked mentions <span className="foot-count">{mentions.length}</span>
          </h2>
          {mentions.length > 0 ? (
            <MentionList id={note.id} className="mention-list" />
          ) : (
            <p className="foot-empty">No backlinks found.</p>
          )}
        </section>
      )}

      {related.length > 0 && (
        <section className="foot-section" aria-labelledby={FOOTER_IDS.related}>
          <h2 className="foot-title" id={FOOTER_IDS.related}>
            Related by tag <span className="foot-count">{related.length}</span>
          </h2>
          <ul className="mention-list">
            {related.map((r) => (
              <li key={r.note.id} className="mention">
                <WikiLink to={r.note.id} />
                <TagRow tags={r.shared} label={`Tags shared with ${r.note.file}`} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </footer>
  )
}

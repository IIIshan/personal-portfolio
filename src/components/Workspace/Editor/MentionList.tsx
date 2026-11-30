import { mentionGroups } from '../../../vault/notes'
import WikiLink from './WikiLink'

/**
 * Linked mentions of a note. Each linking note gets a row with its context as
 * plain text; notes that only link here through `up:` (children) share one row.
 */
export default function MentionList({ id, className, onPick }: { id: string; className: string; onPick?: () => void }) {
  const { direct, children } = mentionGroups(id)
  return (
    <ul className={className}>
      {direct.map((m) => (
        <li key={m.note.id} className={`mention tone-${m.note.section}`}>
          <WikiLink to={m.note.id} onClick={onPick} />
          {m.contexts.length > 0 && <span className="mention-ctx">{m.contexts.join(' · ')}</span>}
        </li>
      ))}
      {children.length > 0 && (
        <li className="mention mention--children">
          {/* the [[brackets]] already separate the links; no dangling "·" when it wraps */}
          <span className="mention-links">
            {children.map((c) => (
              <WikiLink key={c.id} to={c.id} onClick={onPick} />
            ))}
          </span>
          <span className="mention-ctx">child notes</span>
        </li>
      )}
    </ul>
  )
}

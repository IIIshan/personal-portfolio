import type { Note } from '../vault/notes'
import { PROJECT_HEADINGS as H, relatedWritingOf } from '../vault/notes'
import NoteShell from '../components/Workspace/Editor/NoteShell'
import Heading from '../components/Workspace/Editor/Heading'
import WikiLink from '../components/Workspace/Editor/WikiLink'
import NoteCard from '../components/Workspace/Editor/NoteCard'
import LocalGraph from '../components/LocalGraph/LocalGraph'
import { tags, text, wiki } from '../components/Workspace/Editor/Properties'
import type { PropRow } from '../components/Workspace/Editor/Properties'
import { sourceIcon } from '../components/Workspace/Editor/ProjectSource'

type ProjectNote = Extract<Note, { type: 'project' }>

/**
 * A project note. content.ts has one paragraph per project, so the note adds
 * structure, not facts: the tools it names (linked into tech_stack), posts that
 * share its tags, and its neighbourhood in the vault graph.
 */
export default function ProjectView({ note }: { note: ProjectNote }) {
  const p = note.project
  const isVersion = /^v\d/i.test(p.status)
  const writing = relatedWritingOf(note.id)
  const props: PropRow[] = [
    { key: 'type', value: text('project') },
    { key: isVersion ? 'version' : 'status', value: text(p.status), pin: true },
    { key: 'source', value: text(p.meta), pin: true, icon: sourceIcon(p.meta) },
    { key: 'up', value: wiki({ to: note.folder ?? 'projects' }) },
    { key: 'tags', value: tags(note.tags) },
  ]

  return (
    <NoteShell note={note} props={props} showRelated={writing.length === 0}>
      <Heading level={2} id={H.overview.id}>
        {H.overview.text}
      </Heading>
      <p className="lede">{p.description}</p>

      <Heading level={2} id={H.stack.id}>
        {H.stack.text}
      </Heading>
      <p className="note-hint">Tools named in this project, linked into the stack note.</p>
      <ul className="stack-refs">
        {note.stack.map((s) => (
          <li key={s.name} className="stack-ref">
            <WikiLink to="tech_stack" anchor={s.group} label={s.name} />
            <span className="stack-ref-path">
              tech_stack <span aria-hidden="true">›</span> {s.group}
            </span>
          </li>
        ))}
      </ul>

      {writing.length > 0 && (
        <>
          <Heading level={2} id={H.writing.id}>
            {H.writing.text}
          </Heading>
          <p className="note-hint">Posts that share a tag with this project.</p>
          <ul className="card-list">
            {writing.map((r) => (
              <li key={r.note.id}>
                <NoteCard note={r.note} highlightTag={r.shared[0]} level={3} />
              </li>
            ))}
          </ul>
        </>
      )}

      <Heading level={2} id={H.graph.id}>
        {H.graph.text}
      </Heading>
      <LocalGraph noteId={note.id} />
    </NoteShell>
  )
}

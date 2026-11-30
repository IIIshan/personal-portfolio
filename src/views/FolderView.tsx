import type { Note } from '../vault/notes'
import { NOTES } from '../vault/notes'
import { BLOG_INTRO } from '../data/content'
import NoteShell from '../components/Workspace/Editor/NoteShell'
import NoteCard from '../components/Workspace/Editor/NoteCard'
import { num, text, wiki } from '../components/Workspace/Editor/Properties'
import type { PropRow } from '../components/Workspace/Editor/Properties'
import { Icon } from '../components/icons'
import { usePersistentState } from '../hooks/usePersistentState'
import { useMediaQuery } from '../hooks/useMediaQuery'
import PostStats from '../viz/charts/PostStats'
import ProjectCanvas from '../viz/canvas/ProjectCanvas'
import ProjectSource from '../components/Workspace/Editor/ProjectSource'

type FolderNote = Extract<Note, { type: 'folder' }>

/** "GitHub: /ci-pipeline-accelerator" → "GitHub · /ci-pipeline-accelerator" (display only). */

/**
 * Folder note: the index of a folder, one card per note. projects/ can also
 * be laid out as an Obsidian Canvas; blog/ closes with the posts measured.
 */
export default function FolderView({ note }: { note: FolderNote }) {
  const children = note.children.map((id) => NOTES.get(id)).filter((n): n is Note => !!n)
  const isBlog = children.every((c) => c.type === 'post')
  const isProjects = children.length > 0 && children.every((c) => c.type === 'project')
  const [layout, setLayout] = usePersistentState<'list' | 'canvas'>('vault-projects-layout', 'list')
  const coarse = useMediaQuery('(pointer: coarse)')
  const canvas = isProjects && layout === 'canvas'
  const props: PropRow[] = [
    { key: 'type', value: text('folder') },
    { key: 'notes', value: num(children.length) },
    { key: 'sort', value: text(isBlog ? 'date, newest first' : 'vault order') },
    { key: 'up', value: wiki({ to: 'profile' }) },
  ]

  return (
    <NoteShell note={note} props={props}>
      <p className="lede">{isBlog ? BLOG_INTRO : `Everything in ${note.file}/ — open a note for its stack, source and links.`}</p>

      {isProjects && (
        <div className="view-switch" role="group" aria-label="Layout">
          <button type="button" aria-pressed={!canvas} onClick={() => setLayout('list')}>
            <Icon name="list" size={14} />
            List
          </button>
          <button type="button" aria-pressed={canvas} onClick={() => setLayout('canvas')}>
            <Icon name="canvas" size={14} />
            Canvas
          </button>
        </div>
      )}

      {canvas ? (
        <>
          <ProjectCanvas />
          <p className="pc-hint">
            {coarse ? 'Swipe to pan the board.' : 'Drag the board to pan.'} Arrows are the stack links each project makes.
          </p>
        </>
      ) : (
        <ul className="card-list">
          {children.map((c) => (
            <li key={c.id}>
              <NoteCard
                note={c}
                headingId={c.id}
                extra={
                  c.type === 'project' ? (
                    <>
                      <span className="nc-extra-key">source</span> <ProjectSource meta={c.project.meta} />
                    </>
                  ) : undefined
                }
              />
            </li>
          ))}
        </ul>
      )}

      {isBlog && <PostStats />}
    </NoteShell>
  )
}

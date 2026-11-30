import type { Note } from '../vault/notes'
import NoteShell from '../components/Workspace/Editor/NoteShell'
import PostAnatomy from '../viz/charts/PostAnatomy'
import BlogBody from '../components/Workspace/Editor/BlogBody'
import { tags, text, wiki } from '../components/Workspace/Editor/Properties'
import type { PropRow } from '../components/Workspace/Editor/Properties'

type PostNote = Extract<Note, { type: 'post' }>

export default function PostView({ note }: { note: PostNote }) {
  const p = note.post
  const props: PropRow[] = [
    { key: 'date', value: text(p.date, p.date), pin: true },
    { key: 'reading_time', value: text(p.readingTime), pin: true },
    { key: 'status', value: text('published') },
    { key: 'up', value: wiki({ to: note.folder ?? 'blog' }) },
    { key: 'tags', value: tags(note.tags) },
  ]

  return (
    <NoteShell note={note} props={props}>
      <p className="lede lede--post">{p.description}</p>
      <PostAnatomy note={note} />
      <BlogBody note={note} />
    </NoteShell>
  )
}

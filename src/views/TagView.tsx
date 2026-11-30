import { useRef } from 'react'
import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { coTags, notesWithTag, taggedHeadingId } from '../vault/notes'
import { tagNodeId } from '../vault/graph'
import Properties, { num, tags, text } from '../components/Workspace/Editor/Properties'
import type { PropRow } from '../components/Workspace/Editor/Properties'
import NoteCard from '../components/Workspace/Editor/NoteCard'
import LocalGraph from '../components/LocalGraph/LocalGraph'
import { plural } from '../vault/slug'
import { useInView } from '../viz/useInView'
import '../viz/graph/GraphCanvas.css'
import '../viz/charts/charts.css'

/** Tag view: every note carrying #tag, the tags it travels with, and its neighbourhood. */
export default function TagView({ tag }: { tag: string }) {
  const notes = notesWithTag(tag)
  const related = coTags(tag)
  const props: PropRow[] = [
    { key: 'type', value: text('tag') },
    { key: 'notes', value: num(notes.length) },
  ]
  if (related.length) props.push({ key: 'co-tags', value: tags(related.map((r) => r.tag)) })
  const barsRef = useRef<HTMLDivElement>(null)
  const inView = useInView(barsRef)
  const max = Math.max(1, ...related.map((r) => r.count))

  return (
    <article className="note tone-tag note--tag" aria-labelledby="note-title">
      <header className="note-head">
        <h1 id="note-title" className="note-title note-title--tag">
          <span className="title-hash" aria-hidden="true">
            #
          </span>
          <span className="visually-hidden">Tag: </span>
          {tag}
        </h1>
        <Properties rows={props} />
      </header>
      <div className="note-body">
        <p className="lede">
          {notes.length === 1 ? 'One note is' : `${notes.length} notes are`} tagged <strong>#{tag}</strong>.
        </p>
        <ul className="card-list">
          {notes.map((n) => (
            <li key={n.id}>
              <NoteCard note={n} highlightTag={tag} headingId={taggedHeadingId(n.id)} />
            </li>
          ))}
        </ul>

        {related.length > 0 && (
          <figure className={`viz cotags${inView ? ' is-in' : ''}`} aria-labelledby="cotags-title">
            <figcaption className="viz-head">
              <span className="viz-title" id="cotags-title">
                Travels with
              </span>
              <span className="viz-sub">notes that also carry each tag</span>
            </figcaption>
            <div className="cotags-list" ref={barsRef}>
              {related.map((r, i) => (
                <Link key={r.tag} to={`/tags/${r.tag}`} className="ct-row">
                  <span className="ct-name">
                    <span className="title-hash">#</span>
                    {r.tag}
                  </span>
                  <span aria-hidden="true">
                    <span className="ct-bar" style={{ '--w': r.count / max, '--i': i } as CSSProperties} />
                  </span>
                  <span className="ct-count">{plural(r.count, 'note')}</span>
                </Link>
              ))}
            </div>
          </figure>
        )}

        <section className="viz" aria-labelledby="tag-graph-title">
          <div className="viz-head">
            <h2 className="viz-title" id="tag-graph-title">
              Tag graph
            </h2>
          </div>
          <LocalGraph noteId={tagNodeId(tag)} />
        </section>
      </div>
    </article>
  )
}

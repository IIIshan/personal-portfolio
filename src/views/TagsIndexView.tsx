import { useRef } from 'react'
import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { NOTE_LIST, TAG_LIST, notesWithTag } from '../vault/notes'
import type { Section } from '../vault/notes'
import { SECTION_ORDER } from '../vault/vizData'
import Properties, { num } from '../components/Workspace/Editor/Properties'
import type { PropRow } from '../components/Workspace/Editor/Properties'
import { useInView } from '../viz/useInView'
import '../viz/graph/GraphCanvas.css'
import '../viz/charts/charts.css'

const SECTION_LABEL: Record<Section, string> = { profile: 'profile', stack: 'stack', project: 'projects', blog: 'blog' }

/**
 * Obsidian's tag pane as a page and a chart: every tag ranked by how many
 * notes carry it, one segment per note in that note's section hue (the
 * graph's colours). The note names under each bar are the table view.
 */
export default function TagsIndexView() {
  const tagged = NOTE_LIST.filter((n) => n.tags.length > 0).length
  const max = Math.max(...TAG_LIST.map((t) => t.count))
  const listRef = useRef<HTMLUListElement>(null)
  const inView = useInView(listRef)
  const props: PropRow[] = [
    { key: 'tags', value: num(TAG_LIST.length) },
    { key: 'tagged_notes', value: num(tagged) },
  ]
  const sectionsUsed = SECTION_ORDER.filter((s) => TAG_LIST.some((t) => notesWithTag(t.tag).some((n) => n.section === s)))

  return (
    <article className="note tone-tag note--tags" aria-labelledby="note-title">
      <header className="note-head">
        <h1 id="note-title" className="note-title">
          Tags
        </h1>
        <Properties rows={props} />
      </header>
      <div className="note-body">
        <p className="lede">
          Every #tag in the vault, by how many notes carry it. Project tags are the stack tools each project names.
        </p>
        <ul className="viz-legend tf-legend" aria-label="Bar segments: one per note, coloured by section">
          {sectionsUsed.map((s) => (
            <li key={s}>
              <span className={`vl-key g-tone-${s}`} aria-hidden="true" />
              {SECTION_LABEL[s]}
            </li>
          ))}
          <li className="vl-aside">one segment per note</li>
        </ul>
        <ul className={`tag-index${inView ? ' is-in' : ''}`} ref={listRef}>
          {TAG_LIST.map((t, row) => {
            const notes = notesWithTag(t.tag)
            return (
              <li key={t.tag}>
                <Link to={`/tags/${t.tag}`} className="tag-index-item">
                  <span className="tag-index-name">
                    <span className="title-hash">#</span>
                    {t.tag}
                  </span>
                  <span className="tf-bar" aria-hidden="true" style={{ '--max': max } as CSSProperties}>
                    {notes.map((n, j) => (
                      <span
                        key={n.id}
                        className={`tf-seg g-tone-${n.section}`}
                        style={{ '--row': row, '--j': j } as CSSProperties}
                      />
                    ))}
                  </span>
                  <span className="tag-index-count">{t.count === 1 ? '1 note' : `${t.count} notes`}</span>
                  <span className="tag-index-notes">{notes.map((n) => n.id).join(', ')}</span>
                </Link>
              </li>
            )
          })}
        </ul>
      </div>
    </article>
  )
}

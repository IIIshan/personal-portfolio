import { useState } from 'react'
import { Link } from 'react-router-dom'
import { BIO, FRONTMATTER, QUOTES, WORK } from '../data/content'
import type { Note } from '../vault/notes'
import {
  PROFILE_HEADINGS as H, PROJECT_NOTES, POST_NOTES, STACK_NOTE, PROJECTS_FOLDER, BLOG_FOLDER,
  VAULT, workHeadingId, workTags,
} from '../vault/notes'
import { getGraph } from '../vault/graph'
import { plural } from '../vault/slug'
import NoteShell from '../components/Workspace/Editor/NoteShell'
import Heading from '../components/Workspace/Editor/Heading'
import WikiLink from '../components/Workspace/Editor/WikiLink'
import { TagRow } from '../components/Workspace/Editor/TagPill'
import { contact, text, tags } from '../components/Workspace/Editor/Properties'
import type { PropRow } from '../components/Workspace/Editor/Properties'
import { Icon } from '../components/icons'
import Timeline from '../viz/charts/Timeline'

/** A map-of-content row: [[link]] · meta, then a one-line description. */
function MocItem({ note, meta }: { note: Note; meta: string }) {
  return (
    <li className={`moc-item tone-${note.section}`}>
      <div className="moc-line">
        <WikiLink to={note.id} />
        <span className="moc-meta">{meta}</span>
      </div>
      <p className="moc-desc">{note.description}</p>
    </li>
  )
}

function QuoteBlock() {
  const [index, setIndex] = useState(() => Math.floor(Math.random() * QUOTES.length))
  const quote = QUOTES[index]
  return (
    <figure className="quote">
      <Icon name="callout-quote" size={16} className="quote-mark" />
      <blockquote className="quote-text" aria-live="polite">
        <p>{quote.text}</p>
      </blockquote>
      <figcaption className="quote-foot">
        <span className="quote-author">— {quote.author}</span>
        <button
          type="button"
          className="quote-next"
          onClick={() => setIndex((i) => (i + 1) % QUOTES.length)}
          aria-label={`Show another quote (quote ${index + 1} of ${QUOTES.length})`}
        >
          <Icon name="refresh" size={14} />
          <span aria-hidden="true">
            {index + 1}/{QUOTES.length}
          </span>
        </button>
      </figcaption>
    </figure>
  )
}

export default function ProfileView({ note }: { note: Note }) {
  const graph = getGraph(true)
  const posts = [...POST_NOTES].sort((a, b) => b.post.date.localeCompare(a.post.date))

  const props: PropRow[] = [
    // Phones show who and where in the title's subtitle, then how to reach me; the rest is one tap away.
    ...FRONTMATTER.map((f) => ({ key: f.key, value: text(f.value) })),
    { key: 'contact', value: contact(), pin: true },
    { key: 'tags', value: tags(note.tags) },
  ]

  const who = ['role', 'location']
    .map((k) => FRONTMATTER.find((f) => f.key === k)?.value)
    .filter(Boolean)
    .join(' · ')

  return (
    <NoteShell note={note} props={props} subtitle={who}>
      <p className="lede">{BIO}</p>
      <p>
        See my full <WikiLink to={STACK_NOTE.id} /> for details.
      </p>

      <Heading level={2} id={H.moc.id}>
        {H.moc.text}
      </Heading>

      <div className="moc-head">
        <Heading level={3} id={H.projects.id}>
          {H.projects.text}
        </Heading>
        <WikiLink to={PROJECTS_FOLDER.id} className="moc-folder" />
      </div>
      <ul className="moc-list">
        {PROJECT_NOTES.map((p) => (
          <MocItem key={p.id} note={p} meta={p.project.status} />
        ))}
      </ul>

      <div className="moc-head">
        <Heading level={3} id={H.writing.id}>
          {H.writing.text}
        </Heading>
        <WikiLink to={BLOG_FOLDER.id} className="moc-folder" />
      </div>
      <ul className="moc-list">
        {posts.map((p) => (
          <MocItem key={p.id} note={p} meta={`${p.post.date} · ${p.readingTime}`} />
        ))}
      </ul>

      <Heading level={3} id={H.reference.id}>
        {H.reference.text}
      </Heading>
      <ul className="moc-list">
        <MocItem note={STACK_NOTE} meta={`${plural(VAULT.groups, 'group')} · ${plural(VAULT.tools, 'tool')}`} />
        <li className="moc-item tone-neutral">
          <div className="moc-line">
            <Link to="/graph" className="moc-view-link">
              <Icon name="graph" size={14} />
              Graph view
            </Link>
            <span className="moc-meta">
              {plural(graph.nodes.length, 'node')} · {plural(graph.edges.length, 'link')}
            </span>
          </div>
          <p className="moc-desc">Every note, folder and #tag in this vault, and how they connect.</p>
        </li>
      </ul>

      <Heading level={2} id={H.work.id}>
        {H.work.text}
      </Heading>
      <Timeline />
      <ol className="timeline">
        {WORK.map((w) => (
          <li key={w.company} className="tl-item">
            <div className="tl-period">{w.period}</div>
            <div className="tl-main">
              <h3 className="tl-company" id={workHeadingId(w)}>
                {w.company}
              </h3>
              <p className="tl-role">{w.role}</p>
              <p className="tl-desc">{w.description}</p>
              <TagRow tags={workTags(w)} label={`Tools at ${w.company}`} />
            </div>
          </li>
        ))}
      </ol>

      <QuoteBlock />
    </NoteShell>
  )
}

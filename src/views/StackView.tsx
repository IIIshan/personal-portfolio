import { Link } from 'react-router-dom'
import { STACK } from '../data/content'
import type { Note } from '../vault/notes'
import { STACK_HEADING, STACK_NOTE, TAG_INDEX, TOOLS } from '../vault/notes'
import { plural, tagSlug } from '../vault/slug'
import { useCopy } from '../hooks/useCopy'
import NoteShell from '../components/Workspace/Editor/NoteShell'
import Heading from '../components/Workspace/Editor/Heading'
import { num, tags, wiki } from '../components/Workspace/Editor/Properties'
import type { PropRow } from '../components/Workspace/Editor/Properties'
import { Icon } from '../components/icons'
import StackMap from '../viz/charts/StackMap'

const STACK_YAML = ['stack:', ...STACK.map((g) => `  ${g.key}: [${g.values.join(', ')}]`)].join('\n')

/**
 * A tool chip; tools that are also vault tags link to their tag view. The
 * count is the OTHER notes carrying the tag (this note carries them all), so
 * it matches "Where the stack shows up" above.
 */
function ToolChip({ name }: { name: string }) {
  const tag = tagSlug(name)
  const tagged = TAG_INDEX.get(tag) ?? []
  const count = tagged.filter((id) => id !== STACK_NOTE.id).length
  if (count === 0) return <span className="chip">{name}</span>
  return (
    <Link to={`/tags/${tag}`} className="chip chip--link" title={`#${tag} — ${plural(count, 'other note')}`}>
      {name}
      <span className="chip-count">
        <span aria-hidden="true">{count}</span>
        <span className="visually-hidden">, {plural(count, 'other note')} tagged #{tag}</span>
      </span>
    </Link>
  )
}

export default function StackView({ note }: { note: Note }) {
  const { copied, copy } = useCopy()
  const props: PropRow[] = [
    { key: 'groups', value: num(STACK.length) },
    { key: 'tools', value: num(TOOLS.length) },
    { key: 'up', value: wiki({ to: 'profile' }) },
    { key: 'tags', value: tags(note.tags) },
  ]

  return (
    <NoteShell note={note} props={props}>
      {/* "Every tool I reach for" is the owner's own line from the original site; the rest is derived. */}
      <p className="lede">
        Every tool I reach for, in {plural(STACK.length, 'group')}. A tool with a count is also a #tag in this vault —
        open it to see which notes carry it.
      </p>

      <StackMap />

      <div className="section-head">
        <Heading level={2} id={STACK_HEADING.id}>
          {STACK_HEADING.text}
        </Heading>
        <button type="button" className="btn btn--small" onClick={() => copy(STACK_YAML)}>
          <Icon name={copied ? 'check' : 'copy'} size={14} />
          {copied ? 'copied' : 'copy as yaml'}
        </button>
        <span className="visually-hidden" aria-live="polite">
          {copied ? 'Stack copied as YAML' : ''}
        </span>
      </div>

      <dl className="stack-list">
        {STACK.map((g) => (
          <div className="stack-row" id={g.key} key={g.key}>
            <dt className="stack-key">
              <span className="stack-key-name">
                {g.key}
                <span className="stack-key-colon" aria-hidden="true">
                  :
                </span>
              </span>
              <span className="stack-key-count">{g.values.length}</span>
            </dt>
            <dd className="stack-vals">
              <ul className="chips">
                {g.values.map((v) => (
                  <li key={v}>
                    <ToolChip name={v} />
                  </li>
                ))}
              </ul>
            </dd>
          </div>
        ))}
      </dl>
    </NoteShell>
  )
}

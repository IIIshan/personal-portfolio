import type { ReactNode } from 'react'
import type { Note } from '../../../vault/notes'
import { keepDash } from '../../../vault/slug'
import { Icon } from '../../icons'
import Heading from './Heading'
import CodeBlock from './CodeBlock'
import Callout, { calloutTypeFor } from './Callout'
import Diagram from '../../../diagrams/Diagram'

type PostNote = Extract<Note, { type: 'post' }>

/** Auto-link bare URLs inside text (content is compile-time; rendered as JSX text). */
function linkify(text: string): ReactNode {
  const parts = text.split(/(https?:\/\/[^\s)]+)/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    /^https?:\/\//.test(part) ? (
      <a key={i} href={part} target="_blank" rel="noopener noreferrer" className="ext-link">
        {part}
      </a>
    ) : (
      part
    )
  )
}

/**
 * Lists written as "Term — definition" / "Term: definition" on EVERY item get
 * the term emphasised (instruction-like terms in mono). Text is unchanged;
 * mixed lists render plain so emphasis is always consistent within a list.
 */
const TERM_RE = /^(.{2,40}?)( — |: )(.+)$/s

function splitTerm(text: string): [string, string, string] | null {
  const m = TERM_RE.exec(text)
  if (!m || /[.!?]/.test(m[1])) return null
  return [m[1], m[2], m[3]]
}

function ListItems({ items }: { items: string[] }) {
  const parts = items.map(splitTerm)
  const definitional = parts.every((p) => p !== null)
  return (
    <>
      {items.map((item, j) => {
        const p = parts[j]
        if (!definitional || !p) return <li key={j}>{linkify(item)}</li>
        const [term, sep, rest] = p
        const codeLike = /^[A-Z]{2,}$/.test(term) || (/[_/]/.test(term) && !/\s/.test(term))
        return (
          <li key={j}>
            {codeLike ? <code className="md-term md-term--code">{term}</code> : <strong className="md-term">{term}</strong>}
            {sep}
            {linkify(rest)}
          </li>
        )
      })}
    </>
  )
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return ''
  }
}

/** Renders every BlogBlock type from content.ts. */
export default function BlogBody({ note }: { note: PostNote }) {
  let fig = 0
  return (
    <>
      {note.post.body.map((block, i) => {
        switch (block.type) {
          case 'h2':
          case 'h3': {
            const h = note.blockHeadings[i]
            return (
              <Heading key={i} level={block.type === 'h2' ? 2 : 3} id={h?.id ?? `section-${i}`}>
                {keepDash(block.text)}
              </Heading>
            )
          }
          case 'p':
            return <p key={i}>{linkify(block.text)}</p>
          case 'code':
            return <CodeBlock key={i} lang={block.lang} code={block.code} />
          case 'ul':
            return (
              <ul key={i} className="md-list md-list--ul">
                <ListItems items={block.items} />
              </ul>
            )
          case 'ol':
            return (
              <ol key={i} className="md-list md-list--ol">
                <ListItems items={block.items} />
              </ol>
            )
          case 'links':
            return (
              <ul key={i} className="md-links">
                {block.items.map((item, j) => (
                  <li key={j}>
                    <a href={item.url} target="_blank" rel="noopener noreferrer" className="md-link-card">
                      <span className="md-link-label">{item.label}</span>
                      <span className="md-link-host">
                        {hostOf(item.url)}
                        <Icon name="external" size={14} />
                      </span>
                      <span className="visually-hidden"> (opens in a new tab)</span>
                    </a>
                  </li>
                ))}
              </ul>
            )
          case 'blockquote':
            return (
              <blockquote key={i} className="md-quote">
                <p>{linkify(block.text)}</p>
              </blockquote>
            )
          case 'callout':
            return (
              <Callout key={i} type={calloutTypeFor(block.label)} label={block.label}>
                <p>{linkify(block.text)}</p>
              </Callout>
            )
          case 'hr':
            return <hr key={i} className="md-hr" />
          case 'diagram':
            return <Diagram key={i} id={block.id} caption={block.caption} n={++fig} />
          default:
            return null
        }
      })}
    </>
  )
}

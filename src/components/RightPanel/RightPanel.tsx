import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { useShell } from '../../shell/ShellContext'
import { backlinksOf, coTags, FOOTER_IDS, NOTES, notesWithTag, taggedHeadingId } from '../../vault/notes'
import type { Heading } from '../../vault/notes'
import type { View } from '../../vault/routes'
import { formatNumber, keepDash, plural } from '../../vault/slug'
import { useActiveHeading } from '../../hooks/useActiveHeading'
import { useFocusTrap } from '../../hooks/useFocusTrap'
import { usePersistentState } from '../../hooks/usePersistentState'
import { Icon } from '../icons'
import LocalGraph from '../LocalGraph/LocalGraph'
import MentionList from '../Workspace/Editor/MentionList'
import { TagRow } from '../Workspace/Editor/TagPill'
import './RightPanel.css'

type Mode = 'inline' | 'drawer' | 'sheet'

function Section({
  id,
  title,
  count,
  children,
}: {
  id: string
  title: string
  count?: number
  children: ReactNode
}) {
  const [open, setOpen] = usePersistentState(`vault-rp-${id}`, true)
  const bodyId = `rp-body-${id}`
  return (
    <section className="rp-section" aria-labelledby={`rp-h-${id}`}>
      <h2 className="rp-title" id={`rp-h-${id}`}>
        <button
          type="button"
          className={`rp-toggle${open ? ' is-open' : ''}`}
          aria-expanded={open}
          aria-controls={bodyId}
          onClick={() => setOpen(!open)}
        >
          <Icon name="chevron-right" size={14} />
          {title}
          {count !== undefined && <span className="rp-count">{count}</span>}
        </button>
      </h2>
      {open && (
        <div className="rp-body" id={bodyId}>
          {children}
        </div>
      )}
    </section>
  )
}

function Outline({ headings, onPick }: { headings: Heading[]; onPick?: () => void }) {
  const { scrollRef, scrollToId, meta } = useShell()
  const ids = headings.map((h) => h.id)
  const active = useActiveHeading(scrollRef, ids, meta.key)
  const listRef = useRef<HTMLOListElement>(null)

  const inkRef = useRef<HTMLLIElement>(null)

  // Keep the active entry visible inside a long outline.
  useEffect(() => {
    if (!active) return
    const item = listRef.current?.querySelector<HTMLElement>(`[data-id="${CSS.escape(active)}"]`)
    item?.scrollIntoView({ block: 'nearest' })
  }, [active])

  // Scroll-spy ink: one marker glides between entries instead of jumping.
  useLayoutEffect(() => {
    const ink = inkRef.current
    const list = listRef.current
    if (!ink || !list) return
    const item = active ? list.querySelector<HTMLElement>(`[data-id="${CSS.escape(active)}"]`) : null
    if (!item) {
      ink.style.opacity = '0'
      return
    }
    ink.style.opacity = '1'
    ink.style.transform = `translateY(${item.offsetTop}px)`
    ink.style.height = `${item.offsetHeight}px`
    const raf = requestAnimationFrame(() => ink.classList.add('is-ready'))
    return () => cancelAnimationFrame(raf)
  }, [active, headings.length])

  if (headings.length === 0) return <p className="rp-empty">No headings in this note.</p>

  return (
    <ol className="outline" ref={listRef}>
      <li className="outline-ink" ref={inkRef} aria-hidden="true" role="presentation" />
      {headings.map((h) => (
        <li key={h.id} className={`outline-item outline-item--${h.level}`}>
          <a
            href={`#${h.id}`}
            data-id={h.id}
            className={`outline-link${active === h.id ? ' is-active' : ''}`}
            aria-current={active === h.id ? 'location' : undefined}
            onClick={(e) => {
              e.preventDefault()
              onPick?.()
              // Let the sheet close before scrolling the editor underneath.
              requestAnimationFrame(() => scrollToId(h.id))
            }}
          >
            {keepDash(h.text)}
          </a>
        </li>
      ))}
    </ol>
  )
}

interface PanelModel {
  file: string
  outlineTitle: string
  headings: Heading[]
  /** Note whose backlinks are listed; null hides the section (views that can't be linked to). */
  mentionsOf: string | null
  /** Node the panel's local graph centres on; null where the note already shows one inline (projects, tags). */
  graphOf: string | null
  tagsTitle: string
  tags: string[]
  emptyTags: string
}

function panelModel(view: View): PanelModel | null {
  if (view.kind === 'note') {
    const n = view.note
    const folderTags =
      n.type === 'folder' ? [...new Set(n.children.flatMap((id) => NOTES.get(id)?.tags ?? []))] : null
    return {
      file: n.file,
      outlineTitle: 'Outline',
      headings: n.headings,
      mentionsOf: n.id,
      graphOf: n.type === 'project' ? null : n.id,
      tagsTitle: folderTags ? 'Tags in folder' : 'Tags',
      tags: folderTags ?? n.tags,
      emptyTags: 'No tags on this note.',
    }
  }
  if (view.kind === 'tag') {
    return {
      file: `#${view.tag}`,
      outlineTitle: 'Tagged notes',
      headings: notesWithTag(view.tag).map((n) => ({ id: taggedHeadingId(n.id), text: n.file, level: 2 as const })),
      mentionsOf: null,
      // TagView already renders this tag's graph inline.
      graphOf: null,
      tagsTitle: 'Co-tags',
      tags: coTags(view.tag).map((c) => c.tag),
      emptyTags: 'No other tags appear with this one.',
    }
  }
  return null
}

export default function RightPanel({ mode, onClose }: { mode: Mode; onClose?: () => void }) {
  const { view, meta, scrollToId } = useShell()
  const ref = useRef<HTMLElement>(null)
  const modal = mode !== 'inline'
  const [shown, setShown] = useState(!modal)
  useFocusTrap(ref, modal, onClose)

  // Enter transition for drawer / sheet.
  useEffect(() => {
    if (!modal) return
    const raf = requestAnimationFrame(() => setShown(true))
    return () => cancelAnimationFrame(raf)
  }, [modal])

  const model = panelModel(view)
  if (!model) return null
  const mentionCount = model.mentionsOf ? backlinksOf(model.mentionsOf).length : 0
  const s = meta.stats

  const body = (
    <>
      <Section id="outline" title={model.outlineTitle} count={model.headings.length}>
        <Outline headings={model.headings} onPick={modal ? onClose : undefined} />
      </Section>
      {model.mentionsOf && (
        <Section id="mentions" title="Linked mentions" count={mentionCount}>
          {mentionCount === 0 ? (
            <p className="rp-empty">No backlinks found.</p>
          ) : (
            <MentionList id={model.mentionsOf} className="rp-mentions" onPick={modal ? onClose : undefined} />
          )}
        </Section>
      )}
      {model.graphOf && (
        <Section id="local-graph" title="Local graph">
          <LocalGraph noteId={model.graphOf} variant="panel" />
        </Section>
      )}
      <Section id="tags" title={model.tagsTitle} count={model.tags.length}>
        {model.tags.length ? <TagRow tags={model.tags} /> : <p className="rp-empty">{model.emptyTags}</p>}
      </Section>
    </>
  )

  const stats = (
    <p className="rp-stats">
      {s.words !== undefined && <span>{formatNumber(s.words)} words</span>}
      {s.reading && <span>{s.reading} read</span>}
      {s.summary && <span>{s.summary}</span>}
      {s.backlinks !== undefined && (
        <a
          href={`#${FOOTER_IDS.mentions}`}
          onClick={(e) => {
            e.preventDefault()
            onClose?.()
            requestAnimationFrame(() => scrollToId(FOOTER_IDS.mentions))
          }}
        >
          {plural(s.backlinks, 'backlink')}
        </a>
      )}
    </p>
  )

  if (!modal) {
    // No header: the tab and breadcrumb already name the note, and the
    // view header's panel button hides it.
    return (
      <aside
        id="right-panel"
        className={`right-panel right-panel--inline tone-${meta.tone}`}
        aria-label="Outline, backlinks and tags"
      >
        <div className="rp-scroll">{body}</div>
      </aside>
    )
  }

  return (
    <>
      <div className={`rp-scrim${shown ? ' is-open' : ''}`} onClick={onClose} aria-hidden="true" />
      <aside
        ref={ref}
        id="right-panel"
        className={`right-panel right-panel--${mode} tone-${meta.tone}${shown ? ' is-open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="rp-dialog-title"
      >
        {mode === 'sheet' && <div className="rp-grabber" aria-hidden="true" />}
        <div className="rp-header">
          <div className="rp-heading">
            <h2 className="rp-dialog-title" id="rp-dialog-title">
              {model.file}
            </h2>
            {stats}
          </div>
          <button type="button" className="icon-btn rp-close" aria-label="Close panel" onClick={onClose} data-autofocus>
            <Icon name="close" size={20} />
          </button>
        </div>
        <div className="rp-scroll">{body}</div>
      </aside>
    </>
  )
}

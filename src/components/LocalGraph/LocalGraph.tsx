import { useMemo, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { localGraph } from '../../vault/graph'
import type { PlacedNode } from '../../vault/graph'
import { NOTES } from '../../vault/notes'
import { useElementSize } from '../../hooks/useElementSize'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import { noteBadge, notePath } from '../Workspace/Editor/NoteCard'
import { Icon } from '../icons'
import GraphCanvas from '../../viz/graph/GraphCanvas'
import './LocalGraph.css'

function describe(node: PlacedNode) {
  if (node.kind === 'tag') return { title: node.label, meta: 'tag' }
  const note = NOTES.get(node.id.slice(2))
  return note ? { title: notePath(note), meta: noteBadge(note), name: note.title } : { title: node.label, meta: '' }
}

/**
 * A note's neighbourhood on the graph engine: hover traces a node's links,
 * click (or tap, then tap again) opens it, a mouse can pull nodes about.
 * When the note changes, the graph morphs: shared nodes glide to their new
 * places, new ones sprout from a neighbour, the rest fade.
 * `noteId` may be a note id or a tag node id ("t:docker").
 * Everything it shows is also linked from the note itself (properties,
 * stack, mentions), so it is a picture, not the only way in.
 */
export default function LocalGraph({ noteId, variant = 'inline' }: { noteId: string; variant?: 'inline' | 'panel' }) {
  const navigate = useNavigate()
  const boxRef = useRef<HTMLDivElement>(null)
  const size = useElementSize(boxRef)
  const coarse = useMediaQuery('(pointer: coarse)')
  const g = useMemo(() => (size ? localGraph(noteId, size.w, size.h) : null), [noteId, size])
  const isTag = noteId.startsWith('t:')
  const file = isTag ? `#${noteId.slice(2)}` : NOTES.get(noteId)?.file ?? noteId

  const description = useMemo(() => {
    if (!g) return ''
    const label = (id: string) => g.nodes.find((n) => n.id === id)?.label ?? id
    const direct = g.nodes.filter((n) => n.id !== g.center && !g.viaTags.some((v) => v.id === n.id))
    const parts = [`${file} links to ${direct.map((n) => n.label).join(', ')}`]
    for (const v of g.viaTags) parts.push(`${label(v.id)} shares ${label(v.tag)}`)
    return `Local graph: ${parts.join('; ')}.`
  }, [g, file])

  return (
    <figure className={`local-graph local-graph--${variant}`}>
      <div className="lg-canvas" ref={boxRef}>
        {g && size && (
          <GraphCanvas
            nodes={g.nodes}
            edges={g.edges}
            neighbors={g.neighbors}
            width={size.w}
            height={size.h}
            centerId={g.center}
            describe={describe}
            onOpen={(n) => navigate(n.path)}
            ariaLabel={description}
            cardPlacement="below"
            tagLabels={variant !== 'panel'}
          />
        )}
      </div>
      <figcaption className="lg-caption">
        <span>{coarse ? 'Tap to select, tap again to open.' : 'Hover to trace · drag to pull · click to open.'}</span>
        <Link to="/graph" className="lg-open">
          <Icon name="graph" size={14} />
          {variant === 'panel' ? 'Graph view' : 'Open graph view'}
        </Link>
      </figcaption>
    </figure>
  )
}

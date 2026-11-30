import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getGraph, placeNodes } from '../vault/graph'
import type { GraphTone, PlacedNode } from '../vault/graph'
import { NOTES } from '../vault/notes'
import { plural } from '../vault/slug'
import { usePersistentState } from '../hooks/usePersistentState'
import { MOBILE_MQ, useMediaQuery } from '../hooks/useMediaQuery'
import { useElementSize } from '../hooks/useElementSize'
import { useShell } from '../shell/ShellContext'
import { noteBadge, notePath } from '../components/Workspace/Editor/NoteCard'
import { Icon } from '../components/icons'
import GraphCanvas from '../viz/graph/GraphCanvas'
import type { GraphCanvasHandle, NodeInfo } from '../viz/graph/GraphCanvas'
import { DEFAULT_FORCES } from '../viz/graph/sim'
import type { SimForces } from '../viz/graph/sim'
import './GraphView.css'

const TONE_LABEL: Record<GraphTone, string> = {
  profile: 'profile',
  stack: 'stack',
  project: 'projects',
  blog: 'blog',
  tag: 'tags',
}

function describe(node: PlacedNode): NodeInfo {
  if (node.kind === 'tag') return { title: node.label, meta: 'tag' }
  const note = NOTES.get(node.id.slice(2))
  if (!note) return { title: node.label, meta: '' }
  return { title: notePath(note), meta: noteBadge(note), name: note.title }
}

const FORCE_LABEL: Record<keyof SimForces, string> = {
  anchor: 'Center force',
  spring: 'Link force',
  repel: 'Repel force',
  field: 'Cursor field',
}

function Toggle({ label, on, onChange, hint }: { label: string; on: boolean; onChange: (v: boolean) => void; hint?: string }) {
  return (
    <button type="button" className="gs-row gs-toggle" aria-pressed={on} onClick={() => onChange(!on)}>
      <span className="gs-label">
        {label}
        {hint && <span className="gs-hint">{hint}</span>}
      </span>
      <span className="graph-toggle-track" aria-hidden="true">
        <span />
      </span>
    </button>
  )
}

/** Height of the editor pane, so the graph can fill it edge to edge. */
function usePaneHeight() {
  const { scrollRef } = useShell()
  const [h, setH] = useState<number | null>(null)
  useEffect(() => {
    const el = scrollRef.current
    if (!el) return
    const ro = new ResizeObserver(() => setH(el.clientHeight))
    ro.observe(el)
    setH(el.clientHeight)
    return () => ro.disconnect()
  }, [scrollRef])
  return h
}

export default function GraphView() {
  const navigate = useNavigate()
  const { scrollToId } = useShell()
  const [showTags, setShowTags] = usePersistentState('vault-graph-tags', true)
  const [showFolders, setShowFolders] = usePersistentState('vault-graph-folders', true)
  const [labels, setLabels] = usePersistentState('vault-graph-labels', true)
  const [arrows, setArrows] = usePersistentState('vault-graph-arrows', false)
  const [forces, setForces] = usePersistentState<SimForces>('vault-graph-forces', DEFAULT_FORCES)
  const [panelOpen, setPanelOpen] = useState(false)
  const model = useMemo(() => getGraph({ tags: showTags, folders: showFolders }), [showTags, showFolders])
  const phone = useMediaQuery(MOBILE_MQ)
  const coarse = useMediaQuery('(pointer: coarse)')
  const paneH = usePaneHeight()
  const boxRef = useRef<HTMLDivElement>(null)
  const size = useElementSize(boxRef)
  const canvas = useRef<GraphCanvasHandle>(null)
  const [indexHi, setIndexHi] = useState<string | null>(null)
  const [canvasHi, setCanvasHi] = useState<string | null>(null)

  // Overlays: title + legend at the top, zoom + hint at the bottom.
  const insetTop = phone ? 92 : 84
  const insetBottom = phone ? 36 : 12
  const nodes = useMemo(
    () => (size ? [...placeNodes(model, size.w, size.h, insetTop, insetBottom).values()] : null),
    [model, size, insetTop, insetBottom]
  )

  const groups = useMemo(
    () =>
      [
        { title: 'Notes', nodes: model.nodes.filter((n) => n.kind === 'note') },
        { title: 'Folders', nodes: model.nodes.filter((n) => n.kind === 'folder') },
        { title: 'Tags', nodes: model.nodes.filter((n) => n.kind === 'tag') },
      ].filter((g) => g.nodes.length > 0),
    [model]
  )
  const toneCount = (t: GraphTone) => model.nodes.filter((n) => n.tone === t && n.kind !== 'folder').length
  const folderCount = model.nodes.filter((n) => n.kind === 'folder').length
  const orphans = model.nodes.filter((n) => n.degree === 0).length
  const labelOf = (id: string) => model.nodes.find((n) => n.id === id)?.label ?? id

  useEffect(() => {
    if (!panelOpen) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setPanelOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [panelOpen])

  // Phones leave the index heading peeking under the graph: a strip that
  // scrolls the page, since the canvas itself takes every touch.
  const stageH = paneH ? Math.max(phone ? 420 : 480, paneH - (phone ? 52 : 0)) : undefined

  return (
    <div className="graph-view">
      <div className="graph-stage" ref={boxRef} style={{ height: stageH }}>
        {size && nodes && (
          <GraphCanvas
            ref={canvas}
            nodes={nodes}
            edges={model.edges}
            neighbors={model.neighbors}
            width={size.w}
            height={size.h}
            panZoom
            nodeScale={phone ? 1 : 1.2}
            labels={labels}
            arrows={arrows}
            forces={forces}
            highlight={indexHi}
            onHighlight={setCanvasHi}
            describe={describe}
            onOpen={(n) => navigate(n.path)}
            ariaLabel={`Graph of ${model.nodes.length} notes, folders and tags joined by ${model.edges.length} links. The index below lists every node.`}
          >
            <header className="graph-head">
              <h1 className="graph-title">Graph view</h1>
              <p className="graph-stats">
                {plural(model.nodes.length, 'node')} · {plural(model.edges.length, 'link')}
              </p>
              <ul className="graph-legend" aria-label="Legend">
                {(['profile', 'stack', 'project', 'blog'] as GraphTone[]).map((t) => (
                  <li key={t}>
                    <span className={`lg-swatch g-tone-${t}`} aria-hidden="true" />
                    {TONE_LABEL[t]}
                    <span className="lg-count">{toneCount(t)}</span>
                  </li>
                ))}
                {folderCount > 0 && (
                  <li>
                    <span className="lg-swatch lg-swatch--ring" aria-hidden="true" />
                    folder
                    <span className="lg-count">{folderCount}</span>
                  </li>
                )}
                {showTags && (
                  <li>
                    <span className="lg-swatch lg-swatch--tag g-tone-tag" aria-hidden="true" />
                    #tag
                    <span className="lg-count">{toneCount('tag')}</span>
                  </li>
                )}
              </ul>
            </header>

            <div className="graph-settings">
              <button
                type="button"
                className={`gs-gear${panelOpen ? ' is-open' : ''}`}
                aria-expanded={panelOpen}
                aria-controls="graph-settings-panel"
                aria-label="Graph settings"
                onClick={() => setPanelOpen(!panelOpen)}
              >
                <Icon name="settings" size={18} />
              </button>
              {panelOpen && (
                <div className="gs-panel" id="graph-settings-panel" role="group" aria-label="Graph settings">
                  <div className="gs-head">
                    <span className="gs-title">Graph settings</span>
                    <button type="button" className="gs-close" aria-label="Close graph settings" onClick={() => setPanelOpen(false)}>
                      <Icon name="close" size={16} />
                    </button>
                  </div>
                  <section className="gs-section" aria-label="Filters">
                    <h2 className="gs-section-title">Filters</h2>
                    <Toggle label="Tags" on={showTags} onChange={setShowTags} />
                    <Toggle label="Folders" on={showFolders} onChange={setShowFolders} />
                    <p className="gs-note">{orphans === 0 ? 'No orphans: every node links somewhere.' : plural(orphans, 'orphan')}</p>
                  </section>
                  <section className="gs-section" aria-label="Display">
                    <h2 className="gs-section-title">Display</h2>
                    <Toggle label="Labels" hint="hubs always" on={labels} onChange={setLabels} />
                    <Toggle label="Arrows" on={arrows} onChange={setArrows} />
                  </section>
                  <section className="gs-section" aria-label="Forces">
                    <h2 className="gs-section-title">Forces</h2>
                    {(Object.keys(FORCE_LABEL) as Array<keyof SimForces>).map((key) => (
                      <label key={key} className="gs-row gs-slider">
                        <span className="gs-label">{FORCE_LABEL[key]}</span>
                        <input
                          type="range"
                          min={0}
                          max={1}
                          step={0.05}
                          value={forces[key]}
                          onChange={(e) => setForces({ ...forces, [key]: Number(e.target.value) })}
                        />
                      </label>
                    ))}
                  </section>
                  <div className="gs-actions">
                    <button type="button" className="gs-btn" onClick={() => canvas.current?.replay()}>
                      <Icon name="play" size={14} />
                      Animate
                    </button>
                    <button
                      type="button"
                      className="gs-btn"
                      onClick={() => {
                        setForces(DEFAULT_FORCES)
                        canvas.current?.reset()
                      }}
                    >
                      <Icon name="refresh" size={14} />
                      Reset
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="graph-zoom" role="group" aria-label="Zoom">
              <button type="button" className="gz-btn" aria-label="Zoom in" onClick={() => canvas.current?.zoomBy(1.35)}>
                <Icon name="zoom-in" size={16} />
              </button>
              <button type="button" className="gz-btn" aria-label="Zoom out" onClick={() => canvas.current?.zoomBy(1 / 1.35)}>
                <Icon name="zoom-out" size={16} />
              </button>
              <button type="button" className="gz-btn" aria-label="Fit graph to view" onClick={() => canvas.current?.reset()}>
                <Icon name="fit" size={16} />
              </button>
            </div>

            <div className="graph-foot">
              <a
                href="#graph-index-title"
                className="graph-to-index"
                onClick={(e) => {
                  e.preventDefault()
                  scrollToId('graph-index-title')
                }}
              >
                <Icon name="arrow-down" size={14} />
                Index
              </a>
              {!phone && (
                <span className="graph-hint" aria-hidden="true">
                  {coarse
                    ? 'Tap to select · tap again to open · pinch to zoom · hold a node to move it'
                    : 'Scroll to zoom · drag to pan or pull a node · click to open'}
                </span>
              )}
            </div>
          </GraphCanvas>
        )}
      </div>

      <section className="graph-index" aria-labelledby="graph-index-title">
        <h2 id="graph-index-title" className="foot-title">
          Index <span className="foot-count">{model.nodes.length}</span>
        </h2>
        <p className="gi-lede">
          {phone
            ? 'Tap a node to select it, tap again to open; drag to pan, pinch to zoom, hold a node to move it.'
            : 'Every node in the graph, with its link count.'}{' '}
          Focus a row to
          trace it in the graph.
        </p>
        <div className="gi-cols">
          {groups.map((g) => (
            <div className="gi-col" key={g.title}>
              <h3 className="gi-title">
                {g.title} <span className="gi-count">{g.nodes.length}</span>
              </h3>
              <ul className="gi-list">
                {g.nodes.map((n) => (
                  <li key={n.id}>
                    <Link
                      to={n.path}
                      className={`gi-item g-tone-${n.tone}${indexHi === n.id || canvasHi === n.id ? ' is-active' : ''}`}
                      onFocus={() => setIndexHi(n.id)}
                      onBlur={() => setIndexHi(null)}
                      onMouseEnter={() => setIndexHi(n.id)}
                      onMouseLeave={() => setIndexHi(null)}
                    >
                      <span className={`gi-dot${n.kind === 'folder' ? ' gi-dot--ring' : ''}`} aria-hidden="true" />
                      <span className="gi-label">{n.label}</span>
                      <span className="gi-deg" aria-hidden="true">
                        {n.degree}
                      </span>
                      <span className="visually-hidden">
                        , {plural(n.degree, 'link')}: {[...(model.neighbors.get(n.id) ?? [])].map(labelOf).join(', ')}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}

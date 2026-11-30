// URL → view resolution + per-view metadata (tab label, document title, crumbs).
// Values derived from the URL are only ever used for lookups against the vault
// index — unknown paths/tags resolve to the 404 view and are never rendered.

import { VAULT_TITLE, FRONTMATTER } from '../data/content'
import { NOTES, NOTE_BY_PATH, TAG_INDEX, notesWithTag, backlinksOf, VAULT } from './notes'
import type { Note, Section } from './notes'
import { getGraph } from './graph'
import { formatNumber, plural } from './slug'

export type View =
  | { kind: 'note'; note: Note }
  | { kind: 'graph' }
  | { kind: 'tags' }
  | { kind: 'tag'; tag: string }
  | { kind: 'notfound' }

export interface Crumb {
  label: string
  path?: string
}

export interface ViewStats {
  backlinks?: number
  words?: number
  reading?: string
  summary?: string
}

export interface ViewMeta {
  /** Stable key: the normalised path ('' for 404). Used for tabs + scroll memory. */
  key: string
  path: string
  tabLabel: string
  docTitle: string
  description: string
  crumbs: Crumb[]
  tone: Section | 'tag' | 'neutral'
  /** Right panel (outline / mentions / tags) is meaningful for this view. */
  hasPanel: boolean
  stats: ViewStats
}

export function normalizePath(pathname: string): string {
  if (pathname.length > 1) return pathname.replace(/\/+$/, '') || '/'
  return pathname
}

function safeDecode(s: string): string {
  try {
    return decodeURIComponent(s)
  } catch {
    return ''
  }
}

export function resolveView(pathname: string): View {
  const p = normalizePath(pathname)
  const note = NOTE_BY_PATH.get(p)
  if (note) return { kind: 'note', note }
  if (p === '/graph') return { kind: 'graph' }
  if (p === '/tags') return { kind: 'tags' }
  const m = /^\/tags\/([^/]+)$/.exec(p)
  if (m) {
    const tag = safeDecode(m[1]).toLowerCase()
    if (TAG_INDEX.has(tag)) return { kind: 'tag', tag }
  }
  return { kind: 'notfound' }
}

const ROOT: Crumb = { label: VAULT_TITLE, path: '/' }
const suffix = ` — ${VAULT_TITLE}`

export function viewMeta(view: View): ViewMeta {
  switch (view.kind) {
    case 'note': {
      const n = view.note
      const crumbs: Crumb[] = [ROOT]
      if (n.folder) {
        const folder = NOTES.get(n.folder)
        if (folder) crumbs.push({ label: folder.file, path: folder.path })
      }
      crumbs.push({ label: n.file })
      return {
        key: n.path,
        path: n.path,
        tabLabel: n.file,
        docTitle: n.type === 'profile' ? `${VAULT_TITLE} — ${roleLine()}` : `${n.title}${suffix}`,
        description: n.description,
        crumbs,
        tone: n.section,
        hasPanel: true,
        stats: {
          backlinks: backlinksOf(n.id).length,
          words: n.words,
          reading: n.readingTime,
        },
      }
    }
    case 'graph': {
      const g = getGraph(true)
      return {
        key: '/graph',
        path: '/graph',
        tabLabel: 'Graph view',
        docTitle: `Graph view${suffix}`,
        description: `Graph of the vault: ${g.nodes.length} notes, folders and tags joined by ${g.edges.length} links.`,
        crumbs: [ROOT, { label: 'graph view' }],
        tone: 'neutral',
        hasPanel: false,
        stats: { summary: `${plural(g.nodes.length, 'node')} · ${plural(g.edges.length, 'link')}` },
      }
    }
    case 'tags':
      return {
        key: '/tags',
        path: '/tags',
        tabLabel: 'Tags',
        docTitle: `Tags${suffix}`,
        description: `All ${VAULT.tags} tags in the vault.`,
        crumbs: [ROOT, { label: 'tags' }],
        tone: 'tag',
        hasPanel: false,
        stats: { summary: `${plural(VAULT.tags, 'tag')} · ${plural(VAULT.tagged, 'note')}` },
      }
    case 'tag': {
      const count = notesWithTag(view.tag).length
      return {
        key: `/tags/${view.tag}`,
        path: `/tags/${view.tag}`,
        tabLabel: `#${view.tag}`,
        docTitle: `#${view.tag}${suffix}`,
        description: `${plural(count, 'note')} tagged #${view.tag}.`,
        crumbs: [ROOT, { label: 'tags', path: '/tags' }, { label: `#${view.tag}` }],
        tone: 'tag',
        hasPanel: true,
        stats: { summary: `${plural(count, 'note')} tagged` },
      }
    }
    case 'notfound':
      return {
        key: '',
        path: '',
        tabLabel: 'Not found',
        docTitle: `Not found${suffix}`,
        description: 'This note is not in the vault.',
        crumbs: [ROOT, { label: 'not found' }],
        tone: 'neutral',
        hasPanel: false,
        stats: {},
      }
  }
}

/** "DevOps Engineer" — the role property from content.ts. */
function roleLine(): string {
  return FRONTMATTER.find((f) => f.key === 'role')?.value ?? ''
}

export const fmtWords = (n: number) => `${formatNumber(n)} words`

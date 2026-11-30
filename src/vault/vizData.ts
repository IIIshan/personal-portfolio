// ─────────────────────────────────────────────────────────────────────────────
// Numbers the charts draw — all DERIVED from the vault index (notes.ts), which
// is derived from content.ts. No facts live here: only counting.
// ─────────────────────────────────────────────────────────────────────────────

import { WORK } from '../data/content'
import type { BlogBlock } from '../data/content'
import { ALL_LINKS, NOTE_LIST, POST_NOTES, STACK_NOTE, TAG_INDEX, TOOLS, countWords } from './notes'
import type { Note, Section, StackRef } from './notes'
import { STACK } from '../data/content'

type PostNote = Extract<Note, { type: 'post' }>

// ─── Stack: which notes reference each tool ──────────────────────────────────

export interface ToolRefs {
  tool: StackRef
  /** Notes other than tech_stack that carry the tool's #tag or link to it. */
  notes: Note[]
}

/**
 * A note references a tool when it carries the tool's tag, or links into
 * tech_stack for it (the "Stack › Tool" wikilinks projects make).
 */
export const TOOL_REFS: ToolRefs[] = TOOLS.map((tool) => {
  const ids = new Set(TAG_INDEX.get(tool.tag) ?? [])
  for (const l of ALL_LINKS) if (l.to === STACK_NOTE.id && l.context === `Stack › ${tool.name}`) ids.add(l.from)
  ids.delete(STACK_NOTE.id)
  return { tool, notes: NOTE_LIST.filter((n) => ids.has(n.id)) }
})

export interface GroupCoverage {
  group: string
  tools: number
  referenced: number
}

export const GROUP_COVERAGE: GroupCoverage[] = STACK.map((g) => ({
  group: g.key,
  tools: g.values.length,
  referenced: TOOL_REFS.filter((r) => r.tool.group === g.key && r.notes.length > 0).length,
}))

// ─── Posts: stats + anatomy ──────────────────────────────────────────────────

export interface PostStats {
  note: PostNote
  words: number
  /** As authored in content.ts ("18 min"). */
  readingTime: string
  readingMinutes: number
  headings: number
  codeBlocks: number
  callouts: number
  /** Blog diagrams ({ type: 'diagram' } blocks). */
  figures: number
}

export const POST_STATS: PostStats[] = POST_NOTES.map((note) => {
  const body = note.post.body
  return {
    note,
    words: note.words,
    readingTime: note.readingTime,
    readingMinutes: parseInt(note.readingTime, 10) || 0,
    headings: note.headings.length,
    codeBlocks: body.filter((b) => b.type === 'code').length,
    callouts: body.filter((b) => b.type === 'callout').length,
    figures: body.filter((b) => b.type === 'diagram').length,
  }
})

export type BlockKind = 'prose' | 'code' | 'callout' | 'figure'

export interface AnatomyBlock {
  kind: BlockKind
  words: number
}

export interface AnatomySection {
  /** Heading id to jump to (null for the intro before the first h2). */
  id: string | null
  title: string
  /** "4" for "4. Networking Internals …", else null. */
  number: string | null
  words: number
  code: number
  blocks: AnatomyBlock[]
}

function wordsOf(b: BlogBlock): number {
  switch (b.type) {
    case 'h2':
    case 'h3':
    case 'p':
    case 'blockquote':
      return countWords(b.text)
    case 'callout':
      return countWords(b.label, b.text)
    case 'code':
      return countWords(b.code)
    case 'ul':
    case 'ol':
      return countWords(...b.items)
    case 'links':
      return countWords(...b.items.map((i) => i.label))
    case 'hr':
      return 0
    case 'diagram':
      // Figures are drawn by the site, not written by the owner: not counted.
      return 0
  }
}

/** A post as a run of h2 sections, each a run of prose / code / callout blocks. */
export function postAnatomy(note: PostNote): AnatomySection[] {
  const out: AnatomySection[] = []
  let cur: AnatomySection = { id: null, title: 'Intro', number: null, words: 0, code: 0, blocks: [] }
  note.post.body.forEach((b, i) => {
    if (b.type === 'h2') {
      if (cur.blocks.length || cur.id) out.push(cur)
      const h = note.blockHeadings[i]
      const m = /^(\d+)\./.exec(b.text)
      cur = { id: h?.id ?? null, title: b.text, number: m ? m[1] : null, words: wordsOf(b), code: 0, blocks: [] }
      return
    }
    if (b.type === 'hr') return
    const kind: BlockKind =
      b.type === 'code' ? 'code' : b.type === 'callout' ? 'callout' : b.type === 'diagram' ? 'figure' : 'prose'
    const w = wordsOf(b)
    cur.words += w
    if (kind === 'code') cur.code += 1
    const last = cur.blocks[cur.blocks.length - 1]
    if (last && last.kind === kind && kind !== 'figure') last.words += w
    else cur.blocks.push({ kind, words: w })
  })
  out.push(cur)
  return out
}

// ─── Profile timeline ────────────────────────────────────────────────────────

export interface RoleSpan {
  role: string
  company: string
  period: string
  start: number
  /** Year as authored; null = "PRESENT". */
  end: number | null
}

/** Work periods are authored as "2022 — 2023" / "2023 — PRESENT" (years only). */
export const ROLE_SPANS: RoleSpan[] = WORK.map((w) => {
  const [a, b] = w.period.split(/\s*[—–-]\s*/)
  const end = /present/i.test(b ?? '') ? null : parseInt(b, 10)
  return { role: w.role, company: w.company, period: w.period, start: parseInt(a, 10), end: Number.isNaN(end) ? null : end }
}).filter((r) => !Number.isNaN(r.start))

export const POST_DATES = POST_NOTES.map((n) => ({ note: n, date: n.post.date })).sort((a, b) =>
  a.date.localeCompare(b.date)
)

// ─── Tags by section ─────────────────────────────────────────────────────────

export const SECTION_ORDER: Section[] = ['profile', 'stack', 'project', 'blog']

// ─────────────────────────────────────────────────────────────────────────────
// THE VAULT INDEX — everything here is DERIVED from src/data/content.ts.
// Notes, wikilinks, backlinks, tags, headings, word counts and reading time.
// No facts live in this file: only structure and computation.
// ─────────────────────────────────────────────────────────────────────────────

import {
  VAULT_TITLE, FRONTMATTER, HERO_TITLE, TAGS, BIO, WORK,
  PROJECTS, BLOG, BLOG_INTRO, STACK, CONTACT,
} from '../data/content'
import type { BlogBlock, BlogEntry, ProjectEntry, WorkEntry } from '../data/content'
import { FILE_TREE } from '../data/fileTree'
import { basename, escapeRegExp, slugify, tagSlug, uniqueSlugger } from './slug'

export type Section = 'profile' | 'stack' | 'project' | 'blog'

export interface Heading {
  id: string
  text: string
  level: 2 | 3
}

/** A STACK tool referenced from a note: links into tech_stack#group. */
export interface StackRef {
  name: string
  group: string
  tag: string
}

interface NoteBase {
  id: string            // 'profile' | 'ci_pipeline' | 'projects' …
  file: string          // tree/tab label: 'profile.md' | 'projects'
  path: string          // URL
  folder: string | null // parent folder note id
  section: Section      // accent mapping
  title: string         // human title (document.title, previews)
  h1: string            // inline title as rendered (CSS uppercases it)
  description: string
  tags: string[]
  headings: Heading[]
  words: number
  readingTime: string   // "18 min" — posts quote content.ts verbatim
}

export type Note =
  | (NoteBase & { type: 'profile' })
  | (NoteBase & { type: 'stack' })
  | (NoteBase & { type: 'project'; project: ProjectEntry; stack: StackRef[] })
  | (NoteBase & { type: 'post'; post: BlogEntry; blockHeadings: (Heading | null)[] })
  | (NoteBase & { type: 'folder'; children: string[] })

// ─── Tools (from STACK) ───────────────────────────────────────────────────────

export const TOOLS: StackRef[] = STACK.flatMap((g) =>
  g.values.map((name) => ({ name, group: g.key, tag: tagSlug(name) }))
)

/**
 * STACK tools literally named in `text`, in order of first appearance.
 * Longest match wins ("Docker Compose" is not also counted as "Docker").
 */
export function toolsIn(text: string): StackRef[] {
  const taken: Array<[number, number]> = []
  const found: Array<{ ref: StackRef; at: number }> = []
  const byLength = [...TOOLS].sort((a, b) => b.name.length - a.name.length)
  for (const ref of byLength) {
    const re = new RegExp(`(^|[^A-Za-z0-9])(${escapeRegExp(ref.name)})(?![A-Za-z0-9])`, 'g')
    let m: RegExpExecArray | null
    while ((m = re.exec(text)) !== null) {
      const start = m.index + m[1].length
      const end = start + ref.name.length
      if (taken.some(([s, e]) => start < e && end > s)) continue
      taken.push([start, end])
      if (!found.some((f) => f.ref.name === ref.name)) found.push({ ref, at: start })
    }
  }
  return found.sort((a, b) => a.at - b.at).map((f) => f.ref)
}

/** Tags for a work entry — same rule as projects: tools named in its text. */
export function workTags(entry: WorkEntry): string[] {
  return unique(toolsIn(entry.description).map((t) => t.tag))
}

// ─── Counting ─────────────────────────────────────────────────────────────────

const unique = <T,>(xs: T[]): T[] => [...new Set(xs)]

export function countWords(...parts: string[]): number {
  let n = 0
  for (const s of parts) n += s.match(/\S+/g)?.length ?? 0
  return n
}

function blockWords(b: BlogBlock): number {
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

const minutes = (words: number) => `${Math.max(1, Math.round(words / 200))} min`

// ─── Fixed headings for structured notes (renderers import these ids) ─────────

export const PROFILE_HEADINGS = {
  moc:       { id: 'map-of-content',  text: 'Map of content',  level: 2 },
  projects:  { id: 'moc-projects',    text: 'Projects',        level: 3 },
  writing:   { id: 'moc-writing',     text: 'Writing',         level: 3 },
  reference: { id: 'moc-reference',   text: 'Reference',       level: 3 },
  work:      { id: 'work-experience', text: 'Work experience', level: 2 },
} as const satisfies Record<string, Heading>

export const workHeadingId = (entry: WorkEntry) => `work-${slugify(entry.company)}`

export const STACK_HEADING: Heading = { id: 'stack', text: 'Stack', level: 2 }
export const PROJECT_HEADINGS = {
  overview: { id: 'overview',        text: 'Overview',        level: 2 },
  stack:    { id: 'stack',           text: 'Stack',           level: 2 },
  writing:  { id: 'related-writing', text: 'Related writing', level: 2 },
  graph:    { id: 'local-graph',     text: 'Local graph',     level: 2 },
} as const satisfies Record<string, Heading>

/** Ids used by every note's footer (not part of the outline). */
export const FOOTER_IDS = { mentions: 'linked-mentions', related: 'related-notes' } as const

// ─── Build notes ──────────────────────────────────────────────────────────────

const projectFolder = FILE_TREE.find((n) => n.id === 'projects')
const blogFolder = FILE_TREE.find((n) => n.id === 'blog')
const pathOf = (id: string, fallback: string) =>
  FILE_TREE.flatMap((n) => [n, ...(n.children ?? [])]).find((n) => n.id === id)?.path ?? fallback

const projectNotes: Note[] = PROJECTS.map((p) => {
  const id = basename(p.file)
  const stack = toolsIn(p.description)
  return {
    type: 'project',
    id,
    file: p.file,
    path: pathOf(id, `/projects/${id}`),
    folder: projectFolder?.id ?? 'projects',
    section: 'project',
    title: p.title,
    h1: p.displayTitle,
    description: p.description,
    tags: unique(stack.map((s) => s.tag)),
    headings: [PROJECT_HEADINGS.overview, PROJECT_HEADINGS.stack, PROJECT_HEADINGS.graph],
    words: countWords(p.displayTitle, p.description, p.meta, p.status, ...stack.map((s) => s.name)),
    readingTime: '1 min',
    project: p,
    stack,
  }
})
for (const n of projectNotes) n.readingTime = minutes(n.words)

const postNotes: Note[] = BLOG.map((b) => {
  const id = basename(b.file)
  const slug = uniqueSlugger()
  const blockHeadings: (Heading | null)[] = b.body.map((block) =>
    block.type === 'h2' || block.type === 'h3'
      ? { id: slug(block.text), text: block.text, level: block.type === 'h2' ? 2 : 3 }
      : null
  )
  return {
    type: 'post',
    id,
    file: b.file,
    path: pathOf(id, `/blog/${id}`),
    folder: blogFolder?.id ?? 'blog',
    section: 'blog',
    title: b.displayTitle,
    h1: b.displayTitle,
    description: b.description,
    tags: b.tags,
    headings: blockHeadings.filter((h): h is Heading => h !== null),
    words: countWords(b.displayTitle, b.description) + b.body.reduce((n, blk) => n + blockWords(blk), 0),
    readingTime: b.readingTime,
    post: b,
    blockHeadings,
  }
})

const profileWords = countWords(
  HERO_TITLE,
  ...FRONTMATTER.map((f) => f.value),
  ...CONTACT.map((c) => c.label),
  BIO,
  ...PROJECTS.map((p) => `${p.displayTitle} ${p.description}`),
  ...BLOG.map((b) => `${b.displayTitle} ${b.description}`),
  ...WORK.map((w) => `${w.role} ${w.company} ${w.period} ${w.description}`)
)

const profileNote: Note = {
  type: 'profile',
  id: 'profile',
  file: 'profile.md',
  path: pathOf('profile', '/'),
  folder: null,
  section: 'profile',
  title: VAULT_TITLE,
  h1: HERO_TITLE,
  description: BIO,
  tags: TAGS,
  headings: [
    PROFILE_HEADINGS.moc,
    PROFILE_HEADINGS.projects,
    PROFILE_HEADINGS.writing,
    PROFILE_HEADINGS.reference,
    PROFILE_HEADINGS.work,
    ...WORK.map((w): Heading => ({ id: workHeadingId(w), text: w.company, level: 3 })),
  ],
  words: profileWords,
  readingTime: minutes(profileWords),
}

const stackWords = countWords(...STACK.flatMap((g) => [g.key, ...g.values]))
const stackNote: Note = {
  type: 'stack',
  id: 'tech_stack',
  file: 'tech_stack.md',
  path: pathOf('tech_stack', '/stack'),
  folder: null,
  section: 'stack',
  title: 'Tech Stack',
  h1: 'Tech Stack',
  description: `${STACK.length} groups and ${TOOLS.length} tools: ${STACK.map((g) => g.key).join(', ')}.`,
  tags: TAGS,
  headings: [STACK_HEADING, ...STACK.map((g): Heading => ({ id: g.key, text: g.key, level: 3 }))],
  words: stackWords,
  readingTime: minutes(stackWords),
}

function folderNote(
  id: string,
  title: string,
  description: string,
  section: Section,
  children: Note[]
): Note {
  const words = countWords(title, description, ...children.map((c) => `${c.h1} ${c.description}`))
  return {
    type: 'folder',
    id,
    file: id,
    path: pathOf(id, `/${id}`),
    folder: null,
    section,
    title,
    h1: title,
    description,
    tags: [],
    headings: children.map((c): Heading => ({ id: c.id, text: c.h1, level: 2 })),
    words,
    readingTime: minutes(words),
    children: children.map((c) => c.id),
  }
}

const projectsFolderNote = folderNote(
  projectFolder?.id ?? 'projects',
  'Projects',
  `${projectNotes.length} project notes: ${projectNotes.map((p) => p.title).join(', ')}.`,
  'project',
  projectNotes
)
const postsNewestFirst = [...(postNotes as Extract<Note, { type: 'post' }>[])].sort((a, b) =>
  b.post.date.localeCompare(a.post.date)
)
const blogFolderNote = folderNote(blogFolder?.id ?? 'blog', 'Blog', BLOG_INTRO, 'blog', postsNewestFirst)

/** All notes in vault (tree) order. */
export const NOTE_LIST: Note[] = [
  profileNote,
  stackNote,
  projectsFolderNote,
  ...projectNotes,
  blogFolderNote,
  ...postNotes,
]

export const NOTES: ReadonlyMap<string, Note> = new Map(NOTE_LIST.map((n) => [n.id, n]))
export const NOTE_BY_PATH: ReadonlyMap<string, Note> = new Map(NOTE_LIST.map((n) => [n.path, n]))

export const PROJECT_NOTES = projectNotes as Extract<Note, { type: 'project' }>[]
export const POST_NOTES = postNotes as Extract<Note, { type: 'post' }>[]
export const PROJECTS_FOLDER = projectsFolderNote as Extract<Note, { type: 'folder' }>
export const BLOG_FOLDER = blogFolderNote as Extract<Note, { type: 'folder' }>
export const PROFILE_NOTE = profileNote
export const STACK_NOTE = stackNote

// ─── Wikilinks (explicit, mirrored by what the renderers draw) ────────────────

export interface LinkRef {
  from: string
  to: string
  context: string
  anchor?: string
}

const LINKS: LinkRef[] = []
const link = (from: string, to: string, context: string, anchor?: string) =>
  LINKS.push({ from, to, context, anchor })

// profile.md is the map of content
link(profileNote.id, stackNote.id, 'Bio')
link(profileNote.id, projectsFolderNote.id, 'Map of content › Projects')
for (const p of projectNotes) link(profileNote.id, p.id, 'Map of content › Projects')
link(profileNote.id, blogFolderNote.id, 'Map of content › Writing')
for (const b of postNotes) link(profileNote.id, b.id, 'Map of content › Writing')
link(profileNote.id, stackNote.id, 'Map of content › Reference')

// "up" properties (breadcrumb convention)
const up = (from: string, to: string) => link(from, to, `up: [[${to}]]`)
up(stackNote.id, profileNote.id)
up(projectsFolderNote.id, profileNote.id)
up(blogFolderNote.id, profileNote.id)
for (const p of projectNotes) up(p.id, projectsFolderNote.id)
for (const b of postNotes) up(b.id, blogFolderNote.id)

// folder notes list their children
for (const p of projectNotes) link(projectsFolderNote.id, p.id, 'Folder index')
for (const b of postNotes) link(blogFolderNote.id, b.id, 'Folder index')

// project → tech_stack#group for every tool named in the description
for (const p of PROJECT_NOTES) {
  for (const s of p.stack) link(p.id, stackNote.id, `Stack › ${s.name}`, s.group)
}

export const ALL_LINKS: readonly LinkRef[] = LINKS

export interface Mention {
  note: Note
  contexts: string[]
}

function groupMentions(refs: LinkRef[], pick: (r: LinkRef) => string): Mention[] {
  const byNote = new Map<string, string[]>()
  for (const r of refs) {
    const key = pick(r)
    const list = byNote.get(key) ?? []
    if (!list.includes(r.context)) list.push(r.context)
    byNote.set(key, list)
  }
  return NOTE_LIST.filter((n) => byNote.has(n.id)).map((n) => ({ note: n, contexts: mergeContexts(byNote.get(n.id)!) }))
}

/** "Stack › Docker" + "Stack › AWS" → "Stack › Docker, AWS" */
function mergeContexts(contexts: string[]): string[] {
  const out: string[] = []
  const byPrefix = new Map<string, string[]>()
  for (const c of contexts) {
    const i = c.lastIndexOf(' › ')
    if (i < 0) {
      out.push(c)
      continue
    }
    const prefix = c.slice(0, i)
    if (!byPrefix.has(prefix)) {
      byPrefix.set(prefix, [])
      out.push(prefix)
    }
    byPrefix.get(prefix)!.push(c.slice(i + 3))
  }
  return out.map((c) => (byPrefix.has(c) ? `${c} › ${byPrefix.get(c)!.join(', ')}` : c))
}

const BACKLINKS = new Map<string, Mention[]>()
const OUTGOING = new Map<string, Mention[]>()
for (const n of NOTE_LIST) {
  BACKLINKS.set(n.id, groupMentions(LINKS.filter((l) => l.to === n.id && l.from !== n.id), (l) => l.from))
  OUTGOING.set(n.id, groupMentions(LINKS.filter((l) => l.from === n.id && l.to !== n.id), (l) => l.to))
}

export const backlinksOf = (id: string): Mention[] => BACKLINKS.get(id) ?? []
export const outgoingOf = (id: string): Mention[] => OUTGOING.get(id) ?? []

const isUp = (context: string) => context.startsWith('up: ')

/**
 * Backlinks split for display: notes that only point here through their `up:`
 * property are this note's children and collapse into one row; every other
 * backlink keeps its own row and its (non-`up:`) contexts.
 */
export function mentionGroups(id: string): { direct: Mention[]; children: Note[]; total: number } {
  const all = backlinksOf(id)
  const children = all.filter((m) => m.contexts.every(isUp)).map((m) => m.note)
  const direct = all
    .filter((m) => !m.contexts.every(isUp))
    .map((m) => ({ ...m, contexts: m.contexts.filter((c) => !isUp(c)) }))
  return { direct, children, total: all.length }
}

// ─── Tags ─────────────────────────────────────────────────────────────────────

const tagIndex = new Map<string, string[]>()
for (const n of NOTE_LIST) {
  for (const t of n.tags) tagIndex.set(t, [...(tagIndex.get(t) ?? []), n.id])
}
export const TAG_INDEX: ReadonlyMap<string, string[]> = tagIndex

export interface TagCount {
  tag: string
  count: number
}

export const TAG_LIST: TagCount[] = [...tagIndex.entries()]
  .map(([tag, ids]) => ({ tag, count: ids.length }))
  .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag))

export const notesWithTag = (tag: string): Note[] =>
  (tagIndex.get(tag) ?? []).map((id) => NOTES.get(id)!).filter(Boolean)

/** Tags that co-occur with `tag` on at least one note. */
export function coTags(tag: string): TagCount[] {
  const counts = new Map<string, number>()
  for (const n of notesWithTag(tag)) {
    for (const t of n.tags) if (t !== tag) counts.set(t, (counts.get(t) ?? 0) + 1)
  }
  return [...counts.entries()]
    .map(([t, count]) => ({ tag: t, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag))
}

/** Notes sharing at least one tag with `id` that are not already linked either way. */
export function relatedOf(id: string): Array<{ note: Note; shared: string[] }> {
  const self = NOTES.get(id)
  if (!self || self.tags.length === 0) return []
  const linked = new Set([
    ...backlinksOf(id).map((m) => m.note.id),
    ...outgoingOf(id).map((m) => m.note.id),
    id,
  ])
  return NOTE_LIST.filter((n) => !linked.has(n.id) && n.type !== 'folder')
    .map((n) => ({ note: n, shared: n.tags.filter((t) => self.tags.includes(t)) }))
    .filter((r) => r.shared.length > 0)
    .sort((a, b) => b.shared.length - a.shared.length)
}

/** Previous / next sibling inside the same folder. */
export function siblingsOf(id: string): { prev: Note | null; next: Note | null } {
  const self = NOTES.get(id)
  const folder = self?.folder ? NOTES.get(self.folder) : undefined
  if (!folder || folder.type !== 'folder') return { prev: null, next: null }
  const i = folder.children.indexOf(id)
  return {
    prev: i > 0 ? NOTES.get(folder.children[i - 1]) ?? null : null,
    next: i >= 0 && i < folder.children.length - 1 ? NOTES.get(folder.children[i + 1]) ?? null : null,
  }
}

export const tagExists = (tag: string) => tagIndex.has(tag)

/** Posts that share a tag with a project (and aren't already linked to it). */
export const relatedWritingOf = (id: string) => relatedOf(id).filter((r) => r.note.type === 'post')

// Projects with related writing get that section in their outline (before the local graph).
for (const p of projectNotes) {
  if (relatedWritingOf(p.id).length > 0) p.headings.splice(p.headings.length - 1, 0, PROJECT_HEADINGS.writing)
}

/** Section color for a tag-less context, e.g. the tab of a folder note. */
export const sectionOf = (id: string): Section | null => NOTES.get(id)?.section ?? null

export const VAULT = {
  title: VAULT_TITLE,
  notes: NOTE_LIST.length,
  tagged: NOTE_LIST.filter((n) => n.tags.length > 0).length,
  tags: TAG_LIST.length,
  tools: TOOLS.length,
  groups: STACK.length,
}

/** Card ids on a tag view (the right panel's outline jumps to them). */
export const taggedHeadingId = (id: string) => `tagged-${id}`

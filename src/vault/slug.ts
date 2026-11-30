// Small, pure string helpers shared by the vault index, renderers and graph.

/** Heading anchor id: "4.1 The Default Bridge" → "4-1-the-default-bridge". */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/** Tag slug from a tool name: "GitHub Actions" → "github_actions". */
export function tagSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
}

/** "ci_pipeline.md" → "ci_pipeline" */
export function basename(file: string): string {
  return file.replace(/\.md$/i, '')
}

/** Returns a slug function that de-duplicates within one note ("x", "x-2", …). */
export function uniqueSlugger(): (text: string) => string {
  const seen = new Map<string, number>()
  return (text: string) => {
    const base = slugify(text) || 'section'
    const n = seen.get(base) ?? 0
    seen.set(base, n + 1)
    return n === 0 ? base : `${base}-${n + 1}`
  }
}

export function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

const NUMBER_FMT = new Intl.NumberFormat('en-US')
export const formatNumber = (n: number): string => NUMBER_FMT.format(n)

export const plural = (n: number, one: string, many = `${one}s`): string =>
  `${formatNumber(n)} ${n === 1 ? one : many}`

/**
 * Keep a spaced em dash on the line before it ("Dockerfiles — The Blueprint"
 * never wraps as "— The Blueprint"). Display only; ids are slugged separately.
 */
export const keepDash = (text: string): string => text.replace(/ — /g, '\u00a0— ')

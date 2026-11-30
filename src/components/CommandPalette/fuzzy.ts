// ─────────────────────────────────────────────────────────────────────────────
// fzf-style fuzzy subsequence matcher. Pure functions — no React.
// Query chars must appear in the target in order (case-insensitive).
// Bonuses: consecutive runs (strong), word/segment-boundary hits, early first
// match. Penalties: gaps between matched chars.
// ─────────────────────────────────────────────────────────────────────────────

export interface FuzzyResult {
  score: number
  positions: number[]
}

const BOUNDARY_CHARS = new Set(['.', '_', '-', '/', ' '])

const BONUS_CONSECUTIVE = 10 // matched char directly follows the previous match
const BONUS_BOUNDARY = 8     // matched char starts the target or a segment
const BONUS_FIRST_EARLY = 8  // decays by 1 per char the first match is delayed
const GAP_PENALTY_CAP = 8    // gaps cost -1 per skipped char, capped here

/** True when target[index] starts the string or follows a separator. */
function isBoundary(target: string, index: number): boolean {
  return index === 0 || BOUNDARY_CHARS.has(target[index - 1])
}

/** Greedy in-order match of `query` in `target`, first char at/after `start`. */
function matchFrom(query: string, target: string, start: number): FuzzyResult | null {
  const positions: number[] = []
  let from = start
  for (const ch of query) {
    const idx = target.indexOf(ch, from)
    if (idx === -1) return null
    positions.push(idx)
    from = idx + 1
  }

  let score = 0
  for (let i = 0; i < positions.length; i++) {
    score += 1 // base point per matched char
    if (isBoundary(target, positions[i])) score += BONUS_BOUNDARY
    if (i > 0) {
      const gap = positions[i] - positions[i - 1] - 1
      score += gap === 0 ? BONUS_CONSECUTIVE : -Math.min(gap, GAP_PENALTY_CAP)
    }
  }
  score += Math.max(0, BONUS_FIRST_EARLY - positions[0])
  return { score, positions }
}

/**
 * Fuzzy-match `query` against `target`. Returns the best-scoring alignment
 * found by restarting the greedy match at each occurrence of the first query
 * char (so "bc" prefers the consecutive "bc" in "b_x_bc" over b..c).
 * Returns null when the query is not an in-order subsequence of the target.
 */
export function fuzzyMatch(query: string, target: string): FuzzyResult | null {
  const q = query.toLowerCase()
  const t = target.toLowerCase()
  if (q.length === 0) return { score: 0, positions: [] }
  if (q.length > t.length) return null

  let best: FuzzyResult | null = null
  for (let start = t.indexOf(q[0]); start !== -1; start = t.indexOf(q[0], start + 1)) {
    const result = matchFrom(q, t, start)
    if (!result) break // less target remains from later starts — no match there either
    if (!best || result.score > best.score) best = result
  }
  return best
}

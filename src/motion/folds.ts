// Heading folds (NH2): a folded h2/h3 hides the blocks after it until the next
// heading of the same or higher level. State lives on the DOM (data-folded on
// the heading, data-fold-hidden on the blocks) because the blocks belong to
// other components; every note remounts on navigation, so folds never leak.

const level = (h: Element) => (h.tagName === 'H2' ? 2 : 3)

/** The heading's block in .note-body (headings may sit in a .moc-head / .section-head row). */
function blockOf(h: HTMLElement): HTMLElement {
  const p = h.parentElement
  return p && p.matches('.moc-head, .section-head') ? p : h
}

function headingIn(el: Element): Element | null {
  if (el.matches('.heading')) return el
  return el.querySelector(':scope > .heading')
}

function sectionOf(h: HTMLElement): HTMLElement[] {
  const out: HTMLElement[] = []
  const lv = level(h)
  let n = blockOf(h).nextElementSibling as HTMLElement | null
  while (n) {
    const hd = headingIn(n)
    if (hd && level(hd) <= lv) break
    out.push(n)
    n = n.nextElementSibling as HTMLElement | null
  }
  return out
}

export function isFolded(h: HTMLElement): boolean {
  return h.hasAttribute('data-folded')
}

export function setFolded(h: HTMLElement, folded: boolean): void {
  const blocks = sectionOf(h)
  h.toggleAttribute('data-folded', folded)
  h.querySelector('.heading-fold')?.setAttribute('aria-expanded', String(!folded))
  for (const b of blocks) {
    if (folded) {
      b.setAttribute('data-fold-hidden', '')
    } else {
      // Nested folds stay folded: only reveal what isn't hidden by an inner heading.
      b.removeAttribute('data-fold-hidden')
      b.classList.add('fold-reveal')
      b.addEventListener('animationend', () => b.classList.remove('fold-reveal'), { once: true })
    }
  }
  if (!folded) {
    // Re-apply inner folds that were folded before the outer one.
    for (const b of blocks) {
      const hd = headingIn(b) as HTMLElement | null
      if (hd && hd !== h && isFolded(hd)) setFolded(hd, true)
    }
  }
}

/** Unfold everything above `target` so a jump (outline, #hash) always lands on visible text. */
export function revealTarget(target: HTMLElement | null): void {
  if (!target) return
  const scope = target.closest('.note-body')
  if (!scope) return
  if (!target.closest('[data-fold-hidden]')) return
  scope.querySelectorAll<HTMLElement>('.heading[data-folded]').forEach((h) => setFolded(h, false))
}

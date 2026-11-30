// When the shell scrolls to a heading on the reader's behalf (outline, palette,
// post-shape strip, #hash), figures it passes should simply be there — not
// start drawing themselves as empty canvases mid-flight.
let last = -Infinity

export function markJump(): void {
  last = performance.now()
}

export function jumpedRecently(ms = 1500): boolean {
  return performance.now() - last < ms
}

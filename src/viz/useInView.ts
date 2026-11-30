import { useEffect, useState } from 'react'
import type { RefObject } from 'react'

/**
 * True once the element has scrolled into view (sticky). Charts use it to
 * play their entry once; with reduced motion (or no IntersectionObserver)
 * it is true from the start, so everything is visible and nothing moves.
 */
export function useInView(ref: RefObject<Element>, rootMargin = '0px 0px -8% 0px'): boolean {
  const [seen, setSeen] = useState(
    () =>
      typeof window === 'undefined' ||
      typeof IntersectionObserver === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
  useEffect(() => {
    if (seen) return
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setSeen(true)
          io.disconnect()
        }
      },
      { rootMargin }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [ref, rootMargin, seen])
  return seen
}

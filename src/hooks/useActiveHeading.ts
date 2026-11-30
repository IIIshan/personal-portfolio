import { useEffect, useState } from 'react'
import type { RefObject } from 'react'

/**
 * Scrollspy for the editor scroller: the active heading is the last one whose
 * top has passed a line ~30% down the viewport (or the last one at the end).
 */
export function useActiveHeading(scrollRef: RefObject<HTMLElement>, ids: string[], key: string): string | null {
  const [active, setActive] = useState<string | null>(null)
  const signature = ids.join('|')

  useEffect(() => {
    const el = scrollRef.current
    if (!el || ids.length === 0) {
      setActive(null)
      return
    }
    let raf = 0
    const compute = () => {
      raf = 0
      const box = el.getBoundingClientRect()
      const line = box.top + Math.min(160, box.height * 0.3)
      let current: string | null = null
      for (const id of ids) {
        const h = document.getElementById(id)
        if (!h) continue
        if (h.getBoundingClientRect().top <= line) current = id
        else break
      }
      if (el.scrollTop + el.clientHeight >= el.scrollHeight - 2) {
        const last = [...ids].reverse().find((id) => {
          const h = document.getElementById(id)
          return h && h.getBoundingClientRect().top < box.bottom
        })
        if (last) current = last
      }
      setActive(current)
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(compute)
    }
    compute()
    el.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      if (raf) cancelAnimationFrame(raf)
      el.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scrollRef, key, signature])

  return active
}

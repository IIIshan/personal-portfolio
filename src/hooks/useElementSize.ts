import { useEffect, useState } from 'react'
import type { RefObject } from 'react'

/** Content-box size of an element, rounded to whole pixels; null until measured. */
export function useElementSize(ref: RefObject<HTMLElement>) {
  const [size, setSize] = useState<{ w: number; h: number } | null>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      setSize((s) =>
        s && Math.abs(s.w - width) < 1 && Math.abs(s.h - height) < 1
          ? s
          : { w: Math.round(width), h: Math.round(height) }
      )
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [ref])
  return size
}

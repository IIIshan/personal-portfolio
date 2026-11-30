import { useState, useEffect } from 'react'

/** Subscribe to a CSS media query; returns whether it currently matches. */
export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() =>
    typeof window === 'undefined' ? false : window.matchMedia(query).matches
  )

  useEffect(() => {
    const mql = window.matchMedia(query)
    setMatches(mql.matches)
    const handler = (e: MediaQueryListEvent) => setMatches(e.matches)
    mql.addEventListener('change', handler)
    return () => mql.removeEventListener('change', handler)
  }, [query])

  return matches
}

/** Below 768px: phone layout (top app bar, bottom bar, drawers, sheets). */
export const MOBILE_MQ = '(max-width: 767px)'
/** 1024px and up: the file explorer starts expanded. */
export const DESKTOP_MQ = '(min-width: 1024px)'
/** 1200px and up: the right panel docks inline. */
export const WIDE_MQ = '(min-width: 1200px)'
/** A real hover-capable pointer (page previews only appear here). */
export const FINE_POINTER_MQ = '(hover: hover) and (pointer: fine)'

export const useIsMobile = () => useMediaQuery(MOBILE_MQ)

export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

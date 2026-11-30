import { useCallback, useState } from 'react'

/** useState backed by localStorage (JSON). Falls back silently when storage is unavailable. */
export function usePersistentState<T>(key: string, initial: T | (() => T)) {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key)
      if (raw !== null) return JSON.parse(raw) as T
    } catch {
      /* storage blocked or corrupt — use the default */
    }
    return typeof initial === 'function' ? (initial as () => T)() : initial
  })

  const set = useCallback(
    (next: T | ((prev: T) => T)) => {
      setValue((prev) => {
        const v = typeof next === 'function' ? (next as (p: T) => T)(prev) : next
        try {
          localStorage.setItem(key, JSON.stringify(v))
        } catch {
          /* ignore */
        }
        return v
      })
    },
    [key]
  )

  return [value, set] as const
}

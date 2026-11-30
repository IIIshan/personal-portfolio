import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { prefersReducedMotion } from '../../hooks/useMediaQuery'
import { Icon } from '../icons'
import './Tabs.css'

export interface Tab {
  key: string
  path: string
  label: string
  tone: string
  /** Navigation clock of the last visit (least recently used tab is evicted first). */
  usedAt: number
}

interface TabsProps {
  tabs: Tab[]
  activeKey: string
  onSelect: (tab: Tab) => void
  onClose: (tab: Tab) => void
}

const tabId = (key: string) => `tab-${key.replace(/[^a-z0-9]+/gi, '-') || 'home'}`

/** Tab collapse before it leaves the strip (motion.css tabOut). */
const CLOSE_MS = 150

/**
 * Open-note tabs. Roving tabindex: ←/→ Home/End move + open, Delete/Backspace
 * closes, middle-click closes. The × is a pointer affordance drawn inside the
 * tab, so the tablist only owns tabs; keyboard users close with Delete.
 */
export default function Tabs({ tabs, activeKey, onSelect, onClose }: TabsProps) {
  const listRef = useRef<HTMLDivElement>(null)
  const keyboardMove = useRef(false)
  const [fade, setFade] = useState({ left: false, right: false })
  const inkRef = useRef<HTMLSpanElement>(null)
  // Tabs present at first render appear in place; later ones grow in.
  const initialKeys = useRef<Set<string> | null>(null)
  if (initialKeys.current === null) initialKeys.current = new Set(tabs.map((t) => t.key))
  const [closing, setClosing] = useState<Set<string>>(() => new Set())

  /** Collapse the tab, then remove it (the strip closes the gap as it shrinks). */
  const requestClose = useCallback(
    (tab: Tab) => {
      if (closing.has(tab.key)) return
      if (prefersReducedMotion()) {
        onClose(tab)
        return
      }
      setClosing((c) => new Set(c).add(tab.key))
      window.setTimeout(() => {
        setClosing((c) => {
          const n = new Set(c)
          n.delete(tab.key)
          return n
        })
        onClose(tab)
      }, CLOSE_MS)
    },
    [closing, onClose]
  )

  // Keep keyboard focus on the active tab after arrow-key activation.
  useEffect(() => {
    if (!keyboardMove.current) return
    keyboardMove.current = false
    listRef.current?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')?.focus()
  }, [activeKey])

  // Scroll the active tab into view when it changes.
  useEffect(() => {
    listRef.current
      ?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')
      ?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [activeKey, tabs.length])

  // Edge fades only while the strip actually overflows in that direction.
  // Keyed on the tab set: at the cap a tab is swapped without the count changing.
  const signature = tabs.map((t) => t.key).join('|')
  useEffect(() => {
    const el = listRef.current
    if (!el) return
    // tolerance = the strip's own 10px end padding, which is not a hidden tab
    const update = () => {
      const left = el.scrollLeft > 12
      const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 12
      setFade((f) => (f.left === left && f.right === right ? f : { left, right }))
    }
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    el.addEventListener('scroll', update, { passive: true })
    return () => {
      ro.disconnect()
      el.removeEventListener('scroll', update)
    }
  }, [signature])

  // The tone rule slides between tabs instead of jumping (and follows a tab as it grows).
  useLayoutEffect(() => {
    const list = listRef.current
    const ink = inkRef.current
    if (!list || !ink) return
    const place = () => {
      const tab = list.querySelector<HTMLElement>('.tab.is-active')
      if (!tab) {
        ink.style.opacity = '0'
        return
      }
      ink.style.opacity = '1'
      ink.style.width = `${Math.max(0, tab.offsetWidth - 24)}px`
      ink.style.transform = `translateX(${tab.offsetLeft + 12}px)`
      ink.style.setProperty('--ink-tone', getComputedStyle(tab).getPropertyValue('--tone-hi'))
    }
    place()
    // Enable the slide only after the first placement (no sweep in from 0 on load).
    const raf = requestAnimationFrame(() => ink.classList.add('is-ready'))
    const ro = new ResizeObserver(place)
    list.querySelectorAll('.tab').forEach((el) => ro.observe(el))
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
    }
  }, [activeKey, signature])

  if (tabs.length === 0) return <div className="tabs-bar tabs-bar--empty" />

  const moveTo = (index: number) => {
    const tab = tabs[(index + tabs.length) % tabs.length]
    keyboardMove.current = true
    if (tab.key === activeKey) listRef.current?.querySelector<HTMLElement>(`#${tabId(tab.key)}`)?.focus()
    onSelect(tab)
  }

  const activeIndex = tabs.findIndex((t) => t.key === activeKey)
  const fadeClass = `${fade.left ? ' fade-left' : ''}${fade.right ? ' fade-right' : ''}`

  return (
    <div className={`tabs-bar${fadeClass}`}>
    <div className="tabs" role="tablist" aria-label="Open notes" ref={listRef}>
      {tabs.map((tab, index) => {
        const isActive = tab.key === activeKey
        const focusable = isActive || (activeIndex === -1 && index === 0)
        const entering = !initialKeys.current?.has(tab.key)
        const isClosing = closing.has(tab.key)
        return (
          <div
            key={tab.key}
            className={`tab tone-${tab.tone}${isActive ? ' is-active' : ''}${entering ? ' is-entering' : ''}${isClosing ? ' is-closing' : ''}`}
            role="presentation"
          >
            <button
              type="button"
              role="tab"
              id={tabId(tab.key)}
              className="tab-button"
              aria-selected={isActive}
              aria-controls="editor-content"
              aria-keyshortcuts="Delete"
              aria-describedby="tabs-hint"
              tabIndex={focusable ? 0 : -1}
              title={tab.label}
              onClick={() => onSelect(tab)}
              onAuxClick={(e) => {
                if (e.button === 1) {
                  e.preventDefault()
                  requestClose(tab)
                }
              }}
              onKeyDown={(e) => {
                if (e.key === 'ArrowRight') {
                  e.preventDefault()
                  moveTo(index + 1)
                } else if (e.key === 'ArrowLeft') {
                  e.preventDefault()
                  moveTo(index - 1)
                } else if (e.key === 'Home') {
                  e.preventDefault()
                  moveTo(0)
                } else if (e.key === 'End') {
                  e.preventDefault()
                  moveTo(tabs.length - 1)
                } else if (e.key === 'Delete' || e.key === 'Backspace') {
                  e.preventDefault()
                  keyboardMove.current = true
                  requestClose(tab)
                }
              }}
            >
              <span className="tab-dot" aria-hidden="true" />
              <span className="tab-label">{tab.label}</span>
              <span
                className="tab-close"
                aria-hidden="true"
                title={`Close ${tab.label}`}
                onMouseDown={(e) => e.preventDefault()}
                onClick={(e) => {
                  e.stopPropagation()
                  requestClose(tab)
                }}
              >
                <Icon name="close" size={14} />
              </span>
            </button>
          </div>
        )
      })}
      <span className="tab-ink" ref={inkRef} aria-hidden="true" />
    </div>
    <span id="tabs-hint" className="visually-hidden">
      Delete closes the tab.
    </span>
    </div>
  )
}

export { tabId }

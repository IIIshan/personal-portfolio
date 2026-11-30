import { useEffect, useId, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { MOBILE_MQ } from '../../../hooks/useMediaQuery'
import { Icon } from '../../icons'
import type { IconName } from '../../icons'
import './Callout.css'

export type CalloutType = 'abstract' | 'info' | 'tip' | 'example' | 'note' | 'warning' | 'quote'

/** Obsidian's default icon per callout type. */
const ICON: Record<CalloutType, IconName> = {
  abstract: 'callout-abstract',
  info: 'callout-info',
  tip: 'callout-tip',
  example: 'callout-example',
  note: 'callout-note',
  warning: 'callout-warning',
  quote: 'callout-quote',
}

/** Map a content label ("TL;DR", "Key insight") to an Obsidian callout type. */
export function calloutTypeFor(label: string): CalloutType {
  const l = label.trim().toLowerCase()
  if (['tl;dr', 'tldr', 'summary', 'abstract'].includes(l)) return 'abstract'
  if (['audience', 'info'].includes(l)) return 'info'
  if (['key insight', 'tip', 'hint', 'important'].includes(l)) return 'tip'
  if (['real numbers', 'example'].includes(l)) return 'example'
  if (['warning', 'caution', 'attention'].includes(l)) return 'warning'
  if (['quote', 'cite'].includes(l)) return 'quote'
  return 'note'
}

/** Collapsed by default on phones: context a reader can open, not a wall before the post. */
const FOLDED_ON_PHONE: CalloutType[] = ['info']

interface CalloutProps {
  type: CalloutType
  label: string
  children: ReactNode
  /** Obsidian's foldable callout ("> [!tip]-"): the title toggles the body. Default true. */
  foldable?: boolean
}

export default function Callout({ type, label, children, foldable = true }: CalloutProps) {
  const [open, setOpen] = useState(
    () => !(foldable && FOLDED_ON_PHONE.includes(type) && window.matchMedia(MOBILE_MQ).matches)
  )
  const bodyRef = useRef<HTMLDivElement>(null)
  const bodyId = useId()

  // Collapsed text leaves the tab order and the a11y tree (React 18 has no `inert` prop).
  useEffect(() => {
    bodyRef.current?.toggleAttribute('inert', !open)
  }, [open])

  if (!foldable) {
    return (
      <div className={`callout callout--${type}`} role="note">
        <div className="callout-title">
          <Icon name={ICON[type]} size={14} />
          <span>{label}</span>
        </div>
        <div className="callout-body">{children}</div>
      </div>
    )
  }

  return (
    <div className={`callout callout--${type} callout--foldable${open ? '' : ' is-folded'}`} role="note">
      <button
        type="button"
        className="callout-title"
        aria-expanded={open}
        aria-controls={bodyId}
        onClick={() => setOpen((o) => !o)}
      >
        <Icon name={ICON[type]} size={14} />
        <span>{label}</span>
        <Icon name="chevron-down" size={14} className="callout-chev" />
      </button>
      <div className="callout-fold">
        <div className="callout-body" id={bodyId} ref={bodyRef}>
          {children}
        </div>
      </div>
    </div>
  )
}

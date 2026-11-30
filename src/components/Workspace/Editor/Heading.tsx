import type { ReactNode } from 'react'
import { useShell } from '../../../shell/ShellContext'
import { Icon } from '../../icons'
import { toast } from '../../../motion/toast'
import { isFolded, setFolded } from '../../../motion/folds'

interface HeadingProps {
  level: 2 | 3
  id: string
  children: ReactNode
  className?: string
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

/**
 * Note heading with a stable id (outline, deep links), a hover anchor that
 * jumps here and copies the section link, and (pointer only) Obsidian's fold
 * chevron in the left gutter. Both are pointer conveniences: keyboard users
 * get the same links from the outline panel, so they stay out of the tab
 * order and the a11y tree, and folded text is revealed by any jump to it.
 */
export default function Heading({ level, id, children, className = '' }: HeadingProps) {
  const { scrollToId } = useShell()
  const Tag = level === 2 ? 'h2' : 'h3'
  return (
    <Tag id={id} className={`heading heading--${level} ${className}`.trim()}>
      <button
        type="button"
        className="heading-fold"
        aria-hidden="true"
        tabIndex={-1}
        aria-expanded="true"
        title="Fold section"
        onClick={(e) => {
          const h = e.currentTarget.closest('.heading') as HTMLElement | null
          if (h) setFolded(h, !isFolded(h))
        }}
      >
        <Icon name="chevron-down" size={14} />
      </button>
      {children}
      <span
        className="heading-folded-hint"
        aria-hidden="true"
        title="Unfold section"
        onClick={(e) => {
          const h = e.currentTarget.closest('.heading') as HTMLElement | null
          if (h) setFolded(h, false)
        }}
      >
        …
      </span>
      <a
        href={`#${id}`}
        className="heading-anchor"
        aria-hidden="true"
        tabIndex={-1}
        title="Copy link to this section"
        onClick={async (e) => {
          e.preventDefault()
          scrollToId(id)
          const url = `${window.location.origin}${window.location.pathname}#${encodeURIComponent(id)}`
          if (await copyText(url)) toast('Link to section copied', 'link')
        }}
      >
        <Icon name="link" size={14} />
      </a>
    </Tag>
  )
}

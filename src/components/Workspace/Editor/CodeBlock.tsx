import { useEffect, useMemo, useRef, useState } from 'react'
import { highlight } from './highlight'
import { useCopy } from '../../../hooks/useCopy'
import { Icon } from '../../icons'
import { toast } from '../../../motion/toast'
import { plural } from '../../../vault/slug'
import './CodeBlock.css'

const LANG_LABEL: Record<string, string> = {
  bash: 'bash',
  sh: 'sh',
  yaml: 'yaml',
  yml: 'yaml',
  dockerfile: 'Dockerfile',
  text: 'text',
}

/** True while there is more code to the right (touch browsers hide scrollbars). */
function useMoreToRight(ref: React.RefObject<HTMLElement>) {
  const [more, setMore] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const update = () => setMore(el.scrollLeft + el.clientWidth < el.scrollWidth - 1)
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    el.addEventListener('scroll', update, { passive: true })
    // The mono webfont changes the code's width without resizing the <pre>.
    let live = true
    document.fonts?.ready.then(() => live && update())
    return () => {
      live = false
      ro.disconnect()
      el.removeEventListener('scroll', update)
    }
  }, [ref])
  return more
}

export default function CodeBlock({ lang, code }: { lang: string; code: string }) {
  const { copied, copy } = useCopy()
  const preRef = useRef<HTMLPreElement>(null)
  const more = useMoreToRight(preRef)
  // Safe: highlight() HTML-escapes the source first, then only wraps tokens.
  const html = useMemo(() => highlight(code, lang), [code, lang])
  const label = LANG_LABEL[lang] ?? lang
  const lines = code.split('\n').length

  return (
    <figure className={`code-block code-block--${lang}`}>
      <figcaption className="code-bar">
        <span className="code-lang">
          <span className="code-dot" aria-hidden="true" />
          {label}
        </span>
        <button
          type="button"
          className={`code-copy${copied ? ' is-copied' : ''}`}
          onClick={() => copy(code).then((ok) => ok && toast(`Copied ${plural(lines, 'line')} of ${label}`, 'copy'))}
          aria-label={copied ? 'Copied to clipboard' : `Copy ${label} code`}
        >
          <Icon name={copied ? 'check' : 'copy'} size={14} />
          <span aria-hidden="true">{copied ? 'copied' : 'copy'}</span>
        </button>
      </figcaption>
      <div className={`code-body${more ? ' has-more' : ''}`}>
        <pre ref={preRef} className="code-pre" tabIndex={0} role="group" aria-label={`${label} code, ${lines} lines`}>
          <code dangerouslySetInnerHTML={{ __html: html }} />
        </pre>
      </div>
    </figure>
  )
}

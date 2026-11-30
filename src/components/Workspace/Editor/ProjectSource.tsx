import { Icon } from '../../icons'
import type { IconName } from '../../icons'
import './ProjectSource.css'

/**
 * A project's "source" line as authored in content.ts ("GitHub: /repo",
 * "OSS / Terraform Registry"). It names where the code lives but carries no
 * URL, so it is shown with the brand mark and never linked.
 */
export function sourceIcon(meta: string): IconName {
  if (/^github\b/i.test(meta)) return 'github'
  if (/registry|oss/i.test(meta)) return 'package'
  return 'prop-text'
}

/** "GitHub: /ci-pipeline-accelerator" → "GitHub · /ci-pipeline-accelerator". */
export const sourceText = (meta: string) => meta.replace(/:\s+/, ' · ')

export default function ProjectSource({ meta, compact = false }: { meta: string; compact?: boolean }) {
  // Compact (canvas cards): the GitHub mark already says "GitHub", so only the path shows.
  const m = compact ? /^github:\s*(.+)$/i.exec(meta) : null
  return (
    <span className="proj-src">
      <Icon name={sourceIcon(meta)} size={14} className="proj-src-ic" />
      {m ? (
        <>
          <span className="visually-hidden">GitHub: </span>
          <span className="proj-src-text">{m[1]}</span>
        </>
      ) : (
        <span className="proj-src-text">{sourceText(meta)}</span>
      )}
    </span>
  )
}

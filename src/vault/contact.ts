// Contact links, derived from CONTACT in content.ts (display only — the URL and
// the authored label are never changed). The brand icon carries the service,
// so chips show the handle: github.com/IIIshan → "IIIshan".

import { CONTACT } from '../data/content'
import type { ContactLink } from '../data/content'

export type ContactKind = 'github' | 'linkedin' | 'mail' | 'web'

export interface Contact {
  kind: ContactKind
  /** Service name for accessible labels: "GitHub", "LinkedIn", "Email". */
  service: string
  /** Short visible text: the handle or the address. */
  handle: string
  /** The authored label from content.ts (full, used in titles / switcher). */
  label: string
  url: string
  external: boolean
}

function parse(link: ContactLink): Contact {
  if (link.url.startsWith('mailto:')) {
    const address = link.url.slice('mailto:'.length).split('?')[0]
    return { kind: 'mail', service: 'Email', handle: address, label: link.label, url: link.url, external: false }
  }
  let host = ''
  let last = ''
  try {
    const u = new URL(link.url)
    host = u.hostname.replace(/^www\./, '')
    last = u.pathname.split('/').filter(Boolean).pop() ?? ''
  } catch {
    // fall through to the authored label
  }
  if (host === 'github.com' && last) {
    return { kind: 'github', service: 'GitHub', handle: last, label: link.label, url: link.url, external: true }
  }
  if (host.endsWith('linkedin.com') && last) {
    return { kind: 'linkedin', service: 'LinkedIn', handle: last, label: link.label, url: link.url, external: true }
  }
  return { kind: 'web', service: host || 'Link', handle: link.label, label: link.label, url: link.url, external: true }
}

export const CONTACTS: readonly Contact[] = CONTACT.map(parse)

import { CONTACTS } from '../../vault/contact'
import type { Contact } from '../../vault/contact'
import { Icon } from '../icons'
import type { IconName, IconSize } from '../icons'
import './Contact.css'

export const contactIcon = (c: Contact): IconName =>
  c.kind === 'github' ? 'github' : c.kind === 'linkedin' ? 'linkedin' : c.kind === 'mail' ? 'mail' : 'external'

const linkProps = (c: Contact) => (c.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})

/**
 * Compact contact chips: brand glyph + handle. Sized to the text they hold —
 * 24px tall on desktop, 32px on touch with a 44px hit area.
 */
export function ContactChips({ className = '', label = 'Contact' }: { className?: string; label?: string }) {
  return (
    <ul className={`contact-chips ${className}`.trim()} aria-label={label}>
      {CONTACTS.map((c) => (
        <li key={c.url}>
          <a className={`contact-chip contact-chip--${c.kind}`} href={c.url} title={c.label} {...linkProps(c)}>
            <Icon name={contactIcon(c)} size={14} />
            <span className="visually-hidden">{c.service}: </span>
            <span className="contact-handle">{c.handle}</span>
            {c.external && <span className="visually-hidden"> (opens in a new tab)</span>}
          </a>
        </li>
      ))}
    </ul>
  )
}

/** Icon-only contact links (sidebar footer). Named by service + handle; tooltip via title. */
export function ContactIcons({ className = '', size = 16 }: { className?: string; size?: IconSize }) {
  return (
    <ul className={`contact-icons ${className}`.trim()} aria-label="Contact">
      {CONTACTS.map((c) => (
        <li key={c.url}>
          <a
            className={`icon-btn contact-icon contact-icon--${c.kind}`}
            href={c.url}
            title={c.label}
            aria-label={`${c.service}: ${c.handle}${c.external ? ' (opens in a new tab)' : ''}`}
            {...linkProps(c)}
          >
            <Icon name={contactIcon(c)} size={size} />
          </a>
        </li>
      ))}
    </ul>
  )
}

/** Non-interactive contact line (hover preview card). */
export function ContactLine() {
  return (
    <span className="contact-line">
      {CONTACTS.map((c) => (
        <span key={c.url} className="contact-line-item">
          <Icon name={contactIcon(c)} size={14} />
          {c.handle}
        </span>
      ))}
    </span>
  )
}

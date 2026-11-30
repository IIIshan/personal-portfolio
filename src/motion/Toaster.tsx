import { useEffect, useState } from 'react'
import { onToast } from './toast'
import type { ToastMsg } from './toast'
import { Icon } from '../components/icons'

const SHOW_MS = 1800
const EXIT_MS = 180

/**
 * One toast at a time, bottom-centre above the status bar / phone toolbar.
 * Announced politely; never takes focus.
 */
export default function Toaster() {
  const [msg, setMsg] = useState<ToastMsg | null>(null)
  const [leaving, setLeaving] = useState(false)

  useEffect(
    () =>
      onToast((t) => {
        setLeaving(false)
        setMsg(t)
      }),
    []
  )

  useEffect(() => {
    if (!msg) return
    const a = window.setTimeout(() => setLeaving(true), SHOW_MS)
    const b = window.setTimeout(() => setMsg(null), SHOW_MS + EXIT_MS)
    return () => {
      window.clearTimeout(a)
      window.clearTimeout(b)
    }
  }, [msg])

  return (
    <div className="toaster" aria-live="polite" aria-atomic="true">
      {msg && (
        <div key={msg.id} className={`toast${leaving ? ' is-leaving' : ''}`}>
          <Icon name={msg.icon} size={14} />
          <span>{msg.text}</span>
        </div>
      )}
    </div>
  )
}

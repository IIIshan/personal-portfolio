// Tiny toast bus: any component can call toast('Link copied'); <Toaster/> shows it.
import type { IconName } from '../components/icons'

export interface ToastMsg {
  id: number
  text: string
  icon: IconName
}

type Sub = (t: ToastMsg) => void
const subs = new Set<Sub>()
let seq = 0

export function toast(text: string, icon: IconName = 'check'): void {
  const msg = { id: ++seq, text, icon }
  subs.forEach((s) => s(msg))
}

export function onToast(sub: Sub): () => void {
  subs.add(sub)
  return () => {
    subs.delete(sub)
  }
}

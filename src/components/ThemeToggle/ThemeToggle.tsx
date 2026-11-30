import { useShell } from '../../shell/ShellContext'
import { Icon } from '../icons'
import type { IconSize } from '../icons'

/** Theme switch — "same room, lights on". Persists to localStorage 'portfolio-theme'. */
interface Props {
  className?: string
  size?: IconSize
  /** CSS tooltip text (ribbon); without it the native title is used. */
  tip?: string
}

/** The icon turns over as the lights change (key = theme remounts it). */
export default function ThemeToggle({ className = '', size = 14, tip }: Props) {
  const { theme, toggleTheme } = useShell()
  const next = theme === 'dark' ? 'light' : 'dark'
  return (
    <button
      type="button"
      className={`icon-btn theme-toggle ${className}`.trim()}
      onClick={toggleTheme}
      aria-label={`Switch to ${next} theme`}
      title={tip ? undefined : `Switch to ${next} theme`}
      data-tip={tip}
    >
      <span key={theme} className="theme-icon">
        <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={size} />
      </span>
    </button>
  )
}

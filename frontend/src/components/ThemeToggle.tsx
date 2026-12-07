import { MoonIcon, SunIcon } from '@/components/icons'
import { useTheme } from '@/theme/ThemeContext'

type ThemeToggleProps = {
  className?: string
  /** Compact icon control for headers; default is a labeled button. */
  compact?: boolean
}

export function ThemeToggle({ className = '', compact = true }: ThemeToggleProps) {
  const { theme, setTheme } = useTheme()
  const next = theme === 'dark' ? 'light' : 'dark'
  const label = theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'

  return (
    <button
      type="button"
      className={`theme-toggle ${compact ? 'is-compact' : ''} ${className}`.trim()}
      aria-label={label}
      title={label}
      aria-pressed={theme === 'dark'}
      onClick={() => setTheme(next)}
    >
      <span className="theme-toggle-icon" aria-hidden>
        {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
      </span>
      {compact ? null : <span className="theme-toggle-label">{theme === 'dark' ? 'Light' : 'Dark'}</span>}
    </button>
  )
}

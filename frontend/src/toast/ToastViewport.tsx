import clsx from 'clsx'
import type { ToastItem } from './types'

const ICONS: Record<ToastItem['tone'], string> = {
  info: 'ⓘ',
  success: '✓',
  warning: '!',
  danger: '✕',
}

export function ToastViewport({
  items,
  onDismiss,
}: {
  items: ToastItem[]
  onDismiss: (id: string) => void
}) {
  if (items.length === 0) return null

  return (
    <div
      className="toast-viewport"
      aria-live="polite"
      aria-relevant="additions"
    >
      {items.map((toast) => (
        <div
          key={toast.id}
          role={toast.tone === 'danger' ? 'alert' : 'status'}
          className={clsx('toast', `toast-${toast.tone}`)}
        >
          <span aria-hidden className="toast-icon">
            {ICONS[toast.tone]}
          </span>
          <div className="toast-body">
            {toast.title ? (
              <strong className="toast-title">{toast.title}</strong>
            ) : null}
            <p className="toast-message">{toast.message}</p>
          </div>
          <button
            type="button"
            className="toast-close"
            aria-label="Dismiss notification"
            onClick={() => onDismiss(toast.id)}
          >
            ×
          </button>
        </div>
      ))}
    </div>
  )
}

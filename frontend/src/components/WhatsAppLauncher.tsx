import { useId, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { appConfig } from '@/api/config'
import { WhatsAppIcon } from '@/components/icons'

type WhatsAppLauncherProps = {
  /** `composer` sits under the /chat input; `fab` is the floating fallback elsewhere */
  variant?: 'fab' | 'composer'
}

/** WhatsApp handoff — no Meta secrets in the browser. */
export function WhatsAppLauncher({ variant = 'fab' }: WhatsAppLauncherProps) {
  const location = useLocation()
  const [open, setOpen] = useState(false)
  const panelId = useId()

  // On /chat the composer owns the handoff control — hide the corner FAB.
  if (variant === 'fab' && location.pathname.startsWith('/chat')) {
    return null
  }

  if (variant === 'composer') {
    return (
      <div className="wa-composer-handoff" data-tour-target="whatsapp">
        <a
          className="wa-composer-link"
          href={appConfig.whatsappHandoffUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Chat with us on WhatsApp — ${appConfig.whatsappDisplayName}`}
        >
          <WhatsAppIcon className="wa-composer-link-icon" />
          <span>Chat with us</span>
        </a>
        <span className="wa-composer-hint">WhatsApp · {appConfig.whatsappDisplayName}</span>
      </div>
    )
  }

  return (
    <div className={`wa-launcher ${open ? 'is-open' : ''}`}>
      {open ? (
        <section
          id={panelId}
          aria-label="Chat with us on WhatsApp"
          className="wa-launcher-panel"
        >
          <header className="wa-launcher-panel-head">
            <div>
              <h2>Chat with us</h2>
              <p>WhatsApp · opens outside this app</p>
            </div>
            <button
              type="button"
              className="wa-launcher-close"
              aria-label="Minimize chat panel"
              onClick={() => setOpen(false)}
            >
              ×
            </button>
          </header>
          <p className="wa-launcher-copy">
            Continue with <strong>{appConfig.whatsappDisplayName}</strong> on
            WhatsApp. You will leave the web experience for a secure handoff
            link.
          </p>
          <a
            className="wa-launcher-action"
            href={appConfig.whatsappHandoffUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            <WhatsAppIcon className="wa-launcher-action-icon" />
            Open WhatsApp
          </a>
        </section>
      ) : null}

      <button
        type="button"
        className="wa-launcher-fab"
        aria-expanded={open}
        aria-controls={panelId}
        data-tour-target="whatsapp"
        onClick={() => setOpen((v) => !v)}
      >
        {open ? (
          <span aria-hidden>×</span>
        ) : (
          <>
            <WhatsAppIcon className="wa-launcher-fab-icon" />
            <span className="wa-launcher-fab-label">Chat with us</span>
          </>
        )}
      </button>
    </div>
  )
}

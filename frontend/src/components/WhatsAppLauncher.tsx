import { useId, useState } from 'react'
import { appConfig } from '@/api/config'
import { WhatsAppIcon } from '@/components/icons'

/** Bottom-right WhatsApp handoff — no Meta secrets in the browser. */
export function WhatsAppLauncher() {
  const [open, setOpen] = useState(false)
  const panelId = useId()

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

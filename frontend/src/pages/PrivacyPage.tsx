import { Link } from 'react-router-dom'
import { appConfig } from '@/api/config'
import { LOGO_URL } from '@/lib/brand'

export function PrivacyPage() {
  return (
    <div className="terms-page">
      <header className="terms-hero">
        <img src={LOGO_URL} alt="" className="terms-logo" />
        <p className="display-font auth-eyebrow">{appConfig.appName}</p>
        <h1 className="display-font">Privacy policy</h1>
        <p className="subtext">
          How this platform handles account and usage information. This is product
          privacy copy for LRP Revenue Intelligence — not legal advice.
        </p>
        <div className="legal-actions">
          <Link to="/" className="btn btn-primary">
            Back home
          </Link>
          <Link to="/terms" className="btn btn-secondary">
            Terms of use
          </Link>
        </div>
      </header>

      <article className="terms-body seamless-panel">
        <section>
          <h2 className="display-font">1. What we collect</h2>
          <p className="subtext">
            Registration uses phone number, name, optional email, agency membership,
            and authentication credentials processed by the API. Geographic
            permissions and audit events are stored server-side.
          </p>
        </section>
        <section>
          <h2 className="display-font">2. How we use it</h2>
          <p className="subtext">
            Data is used to authenticate you, enforce agency and geography scope,
            answer approved analytics questions, and operate WhatsApp handoff when
            you choose it. The frontend does not store secrets or model-provider keys.
          </p>
        </section>
        <section>
          <h2 className="display-font">3. Tokens & sessions</h2>
          <p className="subtext">
            Access tokens stay in memory. Refresh tokens use session storage that
            clears when the browser tab closes. We avoid putting personal data in
            URLs or client analytics events.
          </p>
        </section>
        <section>
          <h2 className="display-font">4. WhatsApp</h2>
          <p className="subtext">
            Opening “Chat with us” leaves the web app for a public WhatsApp handoff
            URL. Meta credentials never ship in the browser.
          </p>
        </section>
        <section>
          <h2 className="display-font">5. Your choices</h2>
          <p className="subtext">
            You can stop using the service and request account changes through your
            agency administrator. Platform access remains governed by the API.
          </p>
        </section>
        <p className="tiny muted">
          Last updated for platform preview · {new Date().getFullYear()}
        </p>
      </article>
    </div>
  )
}

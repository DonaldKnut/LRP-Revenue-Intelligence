import { Link } from 'react-router-dom'
import { appConfig } from '@/api/config'
import { LOGO_URL } from '@/lib/brand'

export function TermsPage() {
  return (
    <div className="terms-page">
      <header className="terms-hero">
        <img src={LOGO_URL} alt="" className="terms-logo" />
        <p className="display-font auth-eyebrow">{appConfig.appName}</p>
        <h1 className="display-font">Terms of use</h1>
        <p className="subtext">
          A clear agreement for how this platform presents revenue intelligence.
          This page is product copy for the LRP Revenue Intelligence service —
          not legal advice.
        </p>
        <div className="legal-actions">
          <Link to="/" className="btn btn-primary">
            Back home
          </Link>
          <Link to="/privacy" className="btn btn-secondary">
            Privacy policy
          </Link>
        </div>
      </header>

      <article className="terms-body seamless-panel">
        <section>
          <h2 className="display-font">1. Access & accounts</h2>
          <p className="subtext">
            You must register with a phone number you control and complete
            verification. Access tokens are issued by the API. Session handling
            follows the backend contract; the browser never invents permissions.
          </p>
        </section>
        <section>
          <h2 className="display-font">2. LRP PAYE Profile ID</h2>
          <p className="subtext">
            After verification the server may issue an <strong>LRP PAYE Profile ID</strong>.
            It is a platform identifier only. It is not an official government tax
            ID and must not be represented as one.
          </p>
        </section>
        <section>
          <h2 className="display-font">3. Approved data only</h2>
          <p className="subtext">
            Natural-language answers, dashboards, and geography views display
            only what the API returns. The interface must not fabricate figures,
            silently change filters, or reveal unauthorized geography.
          </p>
        </section>
        <section>
          <h2 className="display-font">4. Forecasts & anomalies</h2>
          <p className="subtext">
            Forecasts are projections. Anomalies are statistical signals. Neither
            is presented as an observed fact without the caveats returned by the API.
          </p>
        </section>
        <section>
          <h2 className="display-font">5. WhatsApp handoff</h2>
          <p className="subtext">
            Choosing “Chat with us” opens an official WhatsApp handoff URL. Meta
            credentials never ship in the frontend. Leaving the web app is made
            explicit before you continue.
          </p>
        </section>
        <section>
          <h2 className="display-font">6. Privacy</h2>
          <p className="subtext">
            Do not place secrets in the client. Access tokens are not stored in
            long-lived localStorage. Avoid putting personal data in URLs or
            analytics events.
          </p>
        </section>
        <p className="tiny muted">Last updated for platform preview · {new Date().getFullYear()}</p>
      </article>
    </div>
  )
}

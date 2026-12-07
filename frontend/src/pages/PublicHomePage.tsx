import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { appConfig } from '@/api/config'
import { ThemeToggle } from '@/components/ThemeToggle'
import { HERO_VIDEO_URL, LOGO_URL } from '@/lib/brand'

/** The hero film is heavy, so it is only requested on desktop widths. */
const HERO_VIDEO_QUERY = '(min-width: 900px)'

const FEATURES = [
  {
    title: 'Approved metrics only',
    body: 'Every answer cites its metric, period, source, and freshness. Nothing is invented in the browser.',
    art: 'metrics' as const,
  },
  {
    title: 'Geographic clarity',
    body: 'Explore the LGAs and wards your permissions cover, with aggregation thresholds respected.',
    art: 'geo' as const,
  },
  {
    title: 'Forecasts, labelled',
    body: 'Projections and anomaly signals stay marked as such, so decisions stay grounded in what was measured.',
    art: 'forecast' as const,
  },
]

function FeatureArt({ kind }: { kind: (typeof FEATURES)[number]['art'] }) {
  if (kind === 'metrics') {
    return (
      <svg className="public-feature-art" viewBox="0 0 72 56" fill="none" aria-hidden>
        <rect x="6" y="8" width="40" height="10" rx="3" fill="#0b6b47" fillOpacity="0.16" />
        <rect x="6" y="24" width="52" height="8" rx="3" fill="#0b6b47" fillOpacity="0.1" />
        <rect x="6" y="38" width="28" height="8" rx="3" fill="#0b6b47" fillOpacity="0.1" />
        <circle cx="58" cy="13" r="7" stroke="#0b6b47" strokeWidth="2" />
        <path d="M55 13.5 57.2 15.7 61.5 10.8" stroke="#0b6b47" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    )
  }
  if (kind === 'geo') {
    return (
      <svg className="public-feature-art" viewBox="0 0 72 56" fill="none" aria-hidden>
        <path
          d="M36 8c-9 0-16 7.2-16 16.2 0 11.3 14.2 22.6 15.3 23.4a1.2 1.2 0 0 0 1.4 0C37.8 46.8 52 35.5 52 24.2 52 15.2 45 8 36 8Z"
          stroke="#0b6b47"
          strokeWidth="2"
          fill="#0b6b47"
          fillOpacity="0.08"
        />
        <circle cx="36" cy="24" r="5.5" fill="#0b6b47" fillOpacity="0.22" stroke="#0b6b47" strokeWidth="1.6" />
        <path d="M14 48h44" stroke="#0b6b47" strokeOpacity="0.25" strokeWidth="2" strokeLinecap="round" />
      </svg>
    )
  }
  return (
    <svg className="public-feature-art" viewBox="0 0 72 56" fill="none" aria-hidden>
      <path d="M8 40 24 28l14 8 18-22" stroke="#0b6b47" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="56" cy="14" r="4" fill="#fff" stroke="#0b6b47" strokeWidth="2" />
      <path d="M8 46h56" stroke="#0b6b47" strokeOpacity="0.2" strokeWidth="2" strokeLinecap="round" />
      <rect x="46" y="30" width="18" height="10" rx="5" fill="#c09a5f" fillOpacity="0.2" stroke="#c09a5f" strokeWidth="1.4" />
      <text x="55" y="37.5" textAnchor="middle" fill="#8a6a38" fontSize="7" fontFamily="ui-sans-serif, system-ui">fc</text>
    </svg>
  )
}

const PROVENANCE = [
  { label: 'Metric', value: 'From the approved catalog' },
  { label: 'Period', value: 'Start and end date' },
  { label: 'Source', value: 'Named agency feed' },
  { label: 'Freshness', value: 'Timestamped' },
]

const SAMPLE_BARS = [38, 52, 47, 64, 58, 71, 66, 82]

function useDesktopViewport() {
  const [isDesktop, setIsDesktop] = useState(
    () =>
      typeof window !== 'undefined' && window.matchMedia(HERO_VIDEO_QUERY).matches,
  )

  useEffect(() => {
    const query = window.matchMedia(HERO_VIDEO_QUERY)
    const onChange = (event: MediaQueryListEvent) => setIsDesktop(event.matches)
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [])

  return isDesktop
}

export function PublicHomePage() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [previewLive, setPreviewLive] = useState(false)
  const previewRef = useRef<HTMLDivElement>(null)
  const showHeroVideo = useDesktopViewport()

  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 48)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (!menuOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false)
    }
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [menuOpen])

  useEffect(() => {
    const node = previewRef.current
    if (!node || typeof IntersectionObserver === 'undefined') {
      setPreviewLive(true)
      return
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return
        setPreviewLive(false)
        requestAnimationFrame(() => setPreviewLive(true))
      },
      { threshold: 0.28 },
    )

    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  function closeMenu() {
    setMenuOpen(false)
  }

  return (
    <div className="public-home">
      <header
        className={`public-home-top ${scrolled ? 'is-scrolled' : 'is-over-hero'}`}
      >
        <div className="gpt-brand public-brand">
          <img src={LOGO_URL} alt="" className="gpt-logo public-logo" />
          <div className="public-brand-text">
            <p className="display-font gpt-title public-brand-full">{appConfig.appName}</p>
            <p className="display-font gpt-title public-brand-short" aria-hidden="true">
              LRP
            </p>
          </div>
        </div>

        <nav className="gpt-nav public-nav public-nav-desktop" aria-label="Account">
          <Link to="/terms">Terms</Link>
          <Link to="/privacy">Privacy</Link>
          <Link to="/chat" className="btn btn-secondary public-cta public-cta-header">
            Open assistant
          </Link>
          <Link
            to="/login"
            state={{ from: '/chat' }}
            className="btn btn-primary public-cta public-cta-header"
          >
            Sign in
          </Link>
        </nav>

        <div className="public-home-actions">
          <ThemeToggle className="public-theme-toggle" />
          <button
            type="button"
            className={`public-menu-btn ${menuOpen ? 'is-open' : ''}`}
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            aria-controls="public-mobile-nav"
            onClick={() => setMenuOpen((v) => !v)}
          >
            <span className="public-menu-burger" aria-hidden>
              <i />
              <i />
              <i />
            </span>
          </button>
        </div>
      </header>

      {menuOpen ? (
        <button
          type="button"
          className="public-menu-scrim"
          aria-label="Close menu"
          onClick={closeMenu}
        />
      ) : null}

      <nav
        id="public-mobile-nav"
        className={`public-mobile-nav ${menuOpen ? 'open' : ''}`}
        aria-label="Mobile"
        aria-hidden={!menuOpen}
      >
        <Link to="/terms" onClick={closeMenu}>
          Terms
        </Link>
        <Link to="/privacy" onClick={closeMenu}>
          Privacy
        </Link>
        <Link
          to="/chat"
          className="btn btn-secondary public-cta"
          onClick={closeMenu}
        >
          Open assistant
        </Link>
        <Link
          to="/login"
          state={{ from: '/chat' }}
          className="btn btn-primary public-cta"
          onClick={closeMenu}
        >
          Sign in
        </Link>
      </nav>

      <main>
        <section
          className={`public-hero ${showHeroVideo ? '' : 'is-quiet'}`}
          aria-label="Introduction"
        >
          {showHeroVideo ? (
            <div className="public-hero-media" aria-hidden>
              <video
                className="public-hero-video"
                autoPlay
                muted
                loop
                playsInline
                preload="metadata"
              >
                <source src={HERO_VIDEO_URL} type="video/mp4" />
              </video>
              <div className="public-hero-veil" />
            </div>
          ) : null}

          <div className="public-hero-copy anim-fade-up">
            <p className="public-eyebrow">Lagos Revenue Platform</p>
            <h1 className="display-font">See what your agency collected, and where.</h1>
            <p className="public-lead">
              Ask a question in plain English and get answers scoped to your agency’s
              permissions — each one carrying the metric, reporting period, data source
              and freshness behind it.
            </p>
            <div className="legal-actions public-hero-ctas">
              <Link to="/chat" className="btn btn-primary public-cta public-cta-hero">
                Open the assistant
              </Link>
              <Link
                to="/login"
                state={{ from: '/chat' }}
                className="btn btn-secondary public-cta public-cta-hero"
              >
                Sign in
              </Link>
            </div>
            <ul className="public-hero-provenance" aria-label="Included with every answer">
              {PROVENANCE.map((item) => (
                <li key={item.label}>
                  <span>{item.label}</span>
                  <strong>{item.value}</strong>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="public-illustrate" aria-label="How answers are returned">
          <div className="public-illustrate-copy anim-fade-up">
            <p className="public-eyebrow">Inside the platform</p>
            <h2 className="display-font">Every answer arrives with its paperwork</h2>
            <p>
              Revenue moves from agency sources into scoped views. Measured totals stay
              labelled as measured, forecasts stay labelled as forecasts, and geography is
              limited to the areas your permissions cover.
            </p>
          </div>

          <figure className="public-illustrate-stage anim-fade-up">
            <div
              ref={previewRef}
              className={`answer-preview ${previewLive ? 'is-animated' : ''}`}
              aria-hidden={false}
            >
              <div className="answer-preview-head">
                <span>Example answer</span>
                <strong>IGR.TOTAL.REVENUE</strong>
              </div>
              <div className="answer-preview-body">
                <span className="answer-preview-label">
                  Last 30 days · Lagos Island LGA
                </span>
                <p className="answer-figure">₦1,284,900,000</p>
                <span className="answer-preview-delta">
                  <span className="answer-preview-delta-mark" aria-hidden>
                    ▲
                  </span>
                  4.2% on the previous 30 days
                </span>
              </div>
              <div className="answer-preview-chart" aria-hidden>
                <svg className="answer-preview-spark" viewBox="0 0 240 72" fill="none">
                  <path
                    className="answer-preview-spark-fill"
                    d="M8 54 C28 50, 40 42, 58 40 S90 48, 110 34 S150 18, 172 22 S210 36, 232 16 V64 H8 Z"
                    fill="currentColor"
                    fillOpacity="0.08"
                  />
                  <path
                    className="answer-preview-spark-line"
                    d="M8 54 C28 50, 40 42, 58 40 S90 48, 110 34 S150 18, 172 22 S210 36, 232 16"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                  />
                  <circle
                    className="answer-preview-spark-dot"
                    cx="232"
                    cy="16"
                    r="4.5"
                    fill="var(--paper-raised)"
                    stroke="currentColor"
                    strokeWidth="2"
                  />
                </svg>
                <div className="answer-preview-bars">
                  {SAMPLE_BARS.map((height, index) => (
                    <i
                      key={index}
                      style={
                        {
                          '--bar-h': `${height}%`,
                          animationDelay: `${index * 70}ms`,
                        } as CSSProperties
                      }
                    />
                  ))}
                </div>
              </div>
              <div className="answer-preview-axis" aria-hidden>
                <span>1 Nov</span>
                <span>30 Nov</span>
              </div>
              <dl className="answer-preview-meta">
                <div>
                  <dt>Source</dt>
                  <dd>LRP collections ledger</dd>
                </div>
                <div>
                  <dt>Freshness</dt>
                  <dd>05 Dec 2026, 06:00</dd>
                </div>
                <div>
                  <dt>Coverage</dt>
                  <dd>Agency scope · 4 LGAs</dd>
                </div>
              </dl>
            </div>
            <figcaption className="answer-preview-caption">
              Illustration only — not live agency data.
            </figcaption>
          </figure>
        </section>

        <section className="public-features" aria-label="Capabilities">
          {FEATURES.map((f, i) => (
            <article
              key={f.title}
              className="public-feature anim-fade-up"
              style={{ animationDelay: `${120 + i * 90}ms` }}
            >
              <FeatureArt kind={f.art} />
              <span className="public-feature-index">
                {String(i + 1).padStart(2, '0')}
              </span>
              <h2 className="display-font">{f.title}</h2>
              <p>{f.body}</p>
            </article>
          ))}
        </section>
      </main>

      <footer className="public-footer">
        <div className="public-footer-grid">
          <div className="public-footer-brand">
            <img src={LOGO_URL} alt="" className="public-footer-logo" />
            <div>
              <strong>{appConfig.appName}</strong>
              <p>Measured revenue answers for Lagos agencies.</p>
            </div>
          </div>

          <div>
            <h3>Product</h3>
            <ul>
              <li>
                <Link to="/chat">Assistant</Link>
              </li>
              <li>
                <Link to="/login" state={{ from: '/app' }}>
                  Full workspace
                </Link>
              </li>
              <li>
                <Link to="/register">Create account</Link>
              </li>
            </ul>
          </div>

          <div>
            <h3>Legal</h3>
            <ul>
              <li>
                <Link to="/terms">Terms of use</Link>
              </li>
              <li>
                <Link to="/privacy">Privacy policy</Link>
              </li>
              <li>
                <a href="mailto:support@lrp.example">Support</a>
              </li>
            </ul>
          </div>

          <div>
            <h3>Lagos</h3>
            <ul>
              <li>Agency-scoped access</li>
              <li>PAYE-aware onboarding</li>
              <li>WhatsApp-ready alerts</li>
            </ul>
          </div>
        </div>
        <div className="public-footer-bottom">
          <span>© {new Date().getFullYear()} Lagos Revenue Platform</span>
          <span className="public-footer-dot" aria-hidden>
            ·
          </span>
          <span>Built for clarity</span>
        </div>
      </footer>
    </div>
  )
}

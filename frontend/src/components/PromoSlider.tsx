import { useEffect, useState } from 'react'
import { LOGO_URL, PROMO_SLIDES } from '@/lib/brand'
import { appConfig } from '@/api/config'

export function PromoSlider() {
  const [index, setIndex] = useState(0)

  useEffect(() => {
    const id = window.setInterval(() => {
      setIndex((i) => (i + 1) % PROMO_SLIDES.length)
    }, 5500)
    return () => window.clearInterval(id)
  }, [])

  const slide = PROMO_SLIDES[index]

  return (
    <aside className="promo-panel" aria-label="Product highlights">
      <div className="promo-overlay" />
      {PROMO_SLIDES.map((s, i) => (
        <div
          key={s.id}
          className={`promo-slide ${i === index ? 'active' : ''}`}
          style={{ backgroundImage: `url(${s.image})` }}
          aria-hidden={i !== index}
        />
      ))}

      <div className="promo-content">
        <div className="promo-brand">
          <img src={LOGO_URL} alt="" className="promo-logo" />
          <p className="display-font promo-brand-name">{appConfig.appName}</p>
        </div>

        <div className="promo-copy" aria-live="polite">
          <p className="promo-kicker">Platform preview</p>
          <h2 className="display-font">{slide.title}</h2>
          <p>{slide.body}</p>
        </div>

        <div className="promo-dots" role="tablist" aria-label="Promo slides">
          {PROMO_SLIDES.map((s, i) => (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={i === index}
              className={i === index ? 'dot active' : 'dot'}
              onClick={() => setIndex(i)}
              aria-label={`Show slide ${i + 1}`}
            />
          ))}
        </div>
      </div>
    </aside>
  )
}

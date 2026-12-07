import type { ReactNode } from 'react'
import { ExternalLinkIcon } from '@/components/icons'
import type { AnalyticsResponseLink } from '@/api/types'

const URL_RE = /(https?:\/\/[^\s)]+)|(\bLIRS\s*e-?Tax(?:\s+portal)?\b)/gi

/** Turn plain assistant text into inline nodes with intelligent links. */
export function renderSmartText(text: string): ReactNode[] {
  const nodes: ReactNode[] = []
  let last = 0
  let match: RegExpExecArray | null
  const re = new RegExp(URL_RE.source, 'gi')
  while ((match = re.exec(text)) !== null) {
    if (match.index > last) {
      nodes.push(text.slice(last, match.index))
    }
    const raw = match[0]
    if (/^https?:\/\//i.test(raw)) {
      const href = raw.replace(/[.,;:]+$/, '')
      const trailing = raw.slice(href.length)
      nodes.push(
        <a
          key={`u-${match.index}`}
          className="glass-inline-link"
          href={href}
          target={href.startsWith('http') ? '_blank' : undefined}
          rel={href.startsWith('http') ? 'noopener noreferrer' : undefined}
        >
          {prettyUrlLabel(href)}
          <ExternalLinkIcon className="glass-inline-link-icon" />
        </a>,
      )
      if (trailing) nodes.push(trailing)
    } else {
      nodes.push(
        <a
          key={`l-${match.index}`}
          className="glass-inline-link"
          href="https://etax.lirs.net/"
          target="_blank"
          rel="noopener noreferrer"
        >
          {raw}
          <ExternalLinkIcon className="glass-inline-link-icon" />
        </a>,
      )
    }
    last = match.index + raw.length
  }
  if (last < text.length) nodes.push(text.slice(last))
  return nodes
}

function prettyUrlLabel(href: string): string {
  try {
    const u = new URL(href)
    if (u.hostname.includes('etax.lirs.net')) return 'etax.lirs.net'
    if (u.hostname.includes('lirs.gov.ng')) return 'lirs.gov.ng'
    return u.hostname.replace(/^www\./, '')
  } catch {
    return href
  }
}

export function LinkChips({
  links,
}: {
  links: AnalyticsResponseLink[]
}) {
  if (!links.length) return null
  return (
    <div className="glass-link-chips" aria-label="Helpful links">
      {links.map((link) => {
        const external = link.href.startsWith('http')
        return (
          <a
            key={link.id}
            className={`glass-link-chip kind-${link.kind}`}
            href={link.href}
            target={external ? '_blank' : undefined}
            rel={external ? 'noopener noreferrer' : undefined}
            title={link.description}
          >
            <span className="glass-link-chip-mark" aria-hidden>
              {link.kind === 'official' ? '◎' : link.kind === 'app' ? '→' : '✦'}
            </span>
            <span className="glass-link-chip-copy">
              <strong>{link.label}</strong>
              {link.description ? <small>{link.description}</small> : null}
            </span>
            {external ? (
              <ExternalLinkIcon className="glass-link-chip-icon" />
            ) : null}
          </a>
        )
      })}
    </div>
  )
}

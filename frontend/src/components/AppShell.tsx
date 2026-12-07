import { useEffect, useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '@/auth/AuthContext'
import { appConfig } from '@/api/config'
import {
  loadWorkspaceSidebarCollapsed,
  saveWorkspaceSidebarCollapsed,
} from '@/lib/chatLayout'
import { roleLabel } from '@/lib/phone'
import { Button } from '@/components/ui'
import { LOGO_URL } from '@/lib/brand'
import { useToast } from '@/toast/ToastContext'

const links = [
  { to: '/chat', end: true, label: 'Assistant' },
  { to: '/app', end: true, label: 'Dashboard' },
  { to: '/app/geography', label: 'Geography' },
  { to: '/app/assistant', label: 'NL queries' },
  { to: '/app/insights', label: 'Forecasts & anomalies' },
]

export function AppShell() {
  const { user, logout } = useAuth()
  const toast = useToast()
  const [collapsed, setCollapsed] = useState(() => loadWorkspaceSidebarCollapsed())

  function toggleCollapsed() {
    setCollapsed((v) => {
      const next = !v
      saveWorkspaceSidebarCollapsed(next)
      return next
    })
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null
      const typing =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.isContentEditable
      if (typing) return
      if (e.key === '[' || (e.key.toLowerCase() === 'b' && (e.metaKey || e.ctrlKey))) {
        e.preventDefault()
        toggleCollapsed()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <div className={`shell ${collapsed ? 'sidebar-collapsed' : ''}`}>
      <a className="skip-link" href="#main">
        Skip to content
      </a>

      <button
        type="button"
        className="shell-scrim"
        aria-label="Close menu"
        onClick={() => {
          setCollapsed(true)
          saveWorkspaceSidebarCollapsed(true)
        }}
      />

      <aside className="sidebar" aria-label="Primary">
        <div className="sidebar-brand">
          <div className="sidebar-brand-row">
            <img src={LOGO_URL} alt="" className="sidebar-logo" />
            {!collapsed ? (
              <div>
                <p className="display-font brand-mark">{appConfig.appName}</p>
                <p className="subtext tiny">Revenue intelligence</p>
              </div>
            ) : null}
            <button
              type="button"
              className="shell-dock-btn"
              title="Toggle sidebar ([)"
              aria-label={collapsed ? 'Dock sidebar' : 'Undock sidebar'}
              onClick={toggleCollapsed}
            >
              {collapsed ? '»' : '«'}
            </button>
          </div>
        </div>
        <nav className="side-nav">
          {links.map((link) => (
            <NavLink
              key={link.to + String(link.end)}
              to={link.to}
              end={link.end}
              className={({ isActive }) =>
                isActive ? 'side-link active' : 'side-link'
              }
              title={link.label}
            >
              <span className="side-link-label">{link.label}</span>
            </NavLink>
          ))}
        </nav>
        {user ? (
          <div className="sidebar-user">
            {!collapsed ? (
              <>
                <p>
                  <strong>
                    {user.firstName} {user.lastName}
                  </strong>
                </p>
                <p className="subtext tiny">{roleLabel(user.role)}</p>
                <p className="subtext tiny">{user.agency.name ?? user.agency.code}</p>
              </>
            ) : null}
            <Button
              variant="ghost"
              type="button"
              onClick={() => {
                void logout().then(() => toast.info('You have been signed out.', 'Account'))
              }}
            >
              {collapsed ? 'Out' : 'Log out'}
            </Button>
          </div>
        ) : null}
      </aside>

      <div className="shell-main">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="shell-mobile-menu"
              onClick={toggleCollapsed}
            >
              Menu
            </button>
            <div>
              <p className="subtext tiny">Agency scope</p>
              <p>
                <strong>{user?.agency.name ?? '—'}</strong>
                <span className="subtext">
                  {' '}
                  · {user?.geographicPermissions.length ?? 0} geo permission(s)
                </span>
              </p>
            </div>
          </div>
          {user?.payeProfile ? (
            <div className="paye-chip" title={user.payeProfile.disclaimer}>
              <span className="tiny subtext">LRP PAYE Profile ID</span>
              <strong>{user.payeProfile.profileId}</strong>
            </div>
          ) : null}
        </header>
        <main id="main" className="content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { appConfig } from '@/api/config'
import { useAuth } from '@/auth/AuthContext'
import { Button } from '@/components/ui'
import { IconField, IconTextInput, PasswordField } from '@/components/IconField'
import { PhoneIcon } from '@/components/icons'
import { LOGO_URL } from '@/lib/brand'
import { loginSchema, zodFieldErrors } from '@/lib/validation'
import { resetGuestQuestionCount } from '@/lib/guestChat'
import { errorMessage } from '@/toast/errorMessage'
import { useToast } from '@/toast/ToastContext'

export function LoginPage() {
  const { login, isAuthenticated } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from ?? '/chat'

  const [phone, setPhone] = useState('+234')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)

  if (isAuthenticated) return <Navigate to="/chat" replace />

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    const parsed = loginSchema.safeParse({ phone, password })
    if (!parsed.success) {
      setFieldErrors(zodFieldErrors(parsed.error))
      toast.warning('Check the highlighted fields and try again.')
      return
    }
    setFieldErrors({})
    setBusy(true)
    try {
      await login(parsed.data.phone, parsed.data.password)
      resetGuestQuestionCount()
      toast.success('Signed in successfully.', 'Welcome back')
      navigate(from, { replace: true })
    } catch (err) {
      toast.error(errorMessage(err, 'Login failed'), 'Sign in')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="login-enter">
      <div className="auth-card">
        <img src={LOGO_URL} alt="" className="auth-card-logo" />
        <p className="display-font auth-eyebrow">{appConfig.appName}</p>
        <h1 className="display-font">Welcome back</h1>
        <p className="subtext">
          Sign in with your verified phone to open the revenue assistant.
        </p>
        <form className="stack" onSubmit={(e) => void onSubmit(e)} noValidate>
          <div className="grid-2">
            <IconField
              id="login-phone"
              label="Phone number"
              error={fieldErrors.phone}
              icon={<PhoneIcon />}
            >
              <IconTextInput
                id="login-phone"
                autoComplete="tel"
                inputMode="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </IconField>
            <PasswordField
              id="login-password"
              error={fieldErrors.password}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <p className="auth-note">
            Use your verified phone with country code (e.g. +234…).
          </p>
          <Button type="submit" className="btn-glow" disabled={busy}>
            {busy ? 'Signing in…' : 'Continue'}
          </Button>
        </form>
        <p className="subtext">
          New here? <Link to="/register">Create an account</Link>
        </p>
      </div>
    </div>
  )
}

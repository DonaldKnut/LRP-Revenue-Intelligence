import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { appConfig } from '@/api/config'
import { lrpApi } from '@/api/lrpApi'
import { useAuth } from '@/auth/AuthContext'
import { Button } from '@/components/ui'
import { IconField, IconTextInput, PasswordField } from '@/components/IconField'
import {
  MailIcon,
  PhoneIcon,
  UserIcon,
} from '@/components/icons'
import { LOGO_URL } from '@/lib/brand'
import { registerSchema, zodFieldErrors } from '@/lib/validation'
import { resetGuestQuestionCount } from '@/lib/guestChat'
import { errorMessage } from '@/toast/errorMessage'
import { useToast } from '@/toast/ToastContext'

export function RegisterPage() {
  const navigate = useNavigate()
  const toast = useToast()
  const { acceptTokens } = useAuth()
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('+234')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    const parsed = registerSchema.safeParse({
      firstName,
      lastName,
      email,
      phone,
      password,
    })
    if (!parsed.success) {
      setFieldErrors(zodFieldErrors(parsed.error))
      toast.warning('Check the highlighted fields and try again.')
      return
    }
    setFieldErrors({})
    setBusy(true)
    try {
      const data = parsed.data
      const result = await lrpApi.register({
        phone: data.phone,
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email || undefined,
        agencyId: appConfig.defaultAgencyId,
        password: data.password,
      })

      if (result.accessToken && result.refreshToken) {
        await acceptTokens(result.accessToken, result.refreshToken)
        resetGuestQuestionCount()
        toast.success(
          result.demoVerificationBypassed
            ? 'Account ready. Verification skipped for this demo.'
            : 'Account created. You are signed in.',
          'Welcome',
        )
        navigate('/chat', { replace: true })
        return
      }

      toast.success(
        'Account created. Enter the verification code sent to your phone.',
        'Almost there',
      )
      navigate('/verify', { state: { phone: data.phone } })
    } catch (err) {
      toast.error(errorMessage(err, 'Registration failed'), 'Create account')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth-card">
      <img src={LOGO_URL} alt="" className="auth-card-logo" />
      <p className="display-font auth-eyebrow">{appConfig.appName}</p>
      <h1 className="display-font">Create your access</h1>
      <p className="subtext">
        For this demo, registration signs you in immediately — phone verification
        is skipped so you can explore the assistant without waiting for an OTP.
      </p>
      <form className="stack" onSubmit={(e) => void onSubmit(e)} noValidate>
        <div className="grid-2">
          <IconField id="reg-first" label="First name" error={fieldErrors.firstName} icon={<UserIcon />}>
            <IconTextInput id="reg-first" value={firstName} onChange={(e) => setFirstName(e.target.value)} />
          </IconField>
          <IconField id="reg-last" label="Last name" error={fieldErrors.lastName} icon={<UserIcon />}>
            <IconTextInput id="reg-last" value={lastName} onChange={(e) => setLastName(e.target.value)} />
          </IconField>
        </div>
        <IconField id="reg-email" label="Email (optional)" error={fieldErrors.email} icon={<MailIcon />}>
          <IconTextInput id="reg-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </IconField>
        <div className="grid-2">
          <IconField id="reg-phone" label="Phone number" error={fieldErrors.phone} icon={<PhoneIcon />}>
            <IconTextInput id="reg-phone" inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </IconField>
          <PasswordField
            id="reg-password"
            error={fieldErrors.password}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        <p className="auth-note">
          By creating an account you agree to our{' '}
          <Link to="/terms">Terms of use</Link> and{' '}
          <Link to="/privacy">Privacy policy</Link>. Use a phone with country code
          (e.g. +234…). Password needs at least 10 characters with letters and numbers.
        </p>

        <Button type="submit" className="btn-glow" disabled={busy}>
          {busy ? 'Creating…' : 'Create account'}
        </Button>
      </form>
      <p className="subtext">
        Already registered? <Link to="/login">Sign in</Link>
      </p>
    </div>
  )
}

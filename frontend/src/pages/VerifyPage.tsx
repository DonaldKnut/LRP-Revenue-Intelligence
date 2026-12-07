import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { appConfig } from '@/api/config'
import { lrpApi } from '@/api/lrpApi'
import { Banner, Button } from '@/components/ui'
import { IconField, IconTextInput } from '@/components/IconField'
import { PhoneIcon, ShieldIcon } from '@/components/icons'
import { LOGO_URL } from '@/lib/brand'
import { verifySchema, zodFieldErrors } from '@/lib/validation'
import { errorMessage } from '@/toast/errorMessage'
import { useToast } from '@/toast/ToastContext'

const RESEND_SECONDS = 60

export function VerifyPage() {
  const navigate = useNavigate()
  const toast = useToast()
  const location = useLocation()
  const initialPhone = (location.state as { phone?: string } | null)?.phone ?? ''

  const [phone, setPhone] = useState(initialPhone)
  const [code, setCode] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [payeId, setPayeId] = useState<string | null>(null)
  const [disclaimer, setDisclaimer] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [cooldown, setCooldown] = useState(0)

  useEffect(() => {
    if (cooldown <= 0) return
    const t = window.setTimeout(() => setCooldown((c) => c - 1), 1000)
    return () => window.clearTimeout(t)
  }, [cooldown])

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    const parsed = verifySchema.safeParse({ phone, code })
    if (!parsed.success) {
      setFieldErrors(zodFieldErrors(parsed.error))
      toast.warning('Check the phone and code fields.')
      return
    }
    setFieldErrors({})
    setBusy(true)
    try {
      const res = await lrpApi.verifyPhone(parsed.data)
      setPayeId(res.payeProfileId)
      setDisclaimer(res.payeDisclaimer)
      toast.success('Phone verified. Your LRP PAYE Profile ID is ready.', 'Verified')
    } catch (err) {
      toast.error(errorMessage(err, 'Verification failed'), 'Verify phone')
    } finally {
      setBusy(false)
    }
  }

  async function onResend() {
    const parsed = verifySchema.pick({ phone: true }).safeParse({ phone })
    if (!parsed.success) {
      setFieldErrors(zodFieldErrors(parsed.error))
      toast.warning('Enter a valid phone number first.')
      return
    }
    try {
      const res = await lrpApi.resendCode(parsed.data.phone)
      toast.info(res.message || 'A new code has been sent.', 'Code resent')
      setCooldown(RESEND_SECONDS)
    } catch (err) {
      toast.error(errorMessage(err, 'Could not resend code'), 'Resend code')
    }
  }

  if (payeId) {
    return (
      <div className="auth-card">
        <img src={LOGO_URL} alt="" className="auth-card-logo" />
        <h1 className="display-font">You are verified</h1>
        <Banner tone="success" title="LRP PAYE Profile ID">
          <p className="paye-id">{payeId}</p>
          <p className="tiny">{disclaimer}</p>
          <p className="tiny">
            Issued by this platform only — not an official government tax identifier.
          </p>
        </Banner>
        <Button type="button" className="btn-glow" onClick={() => navigate('/login')}>
          Enter the assistant
        </Button>
      </div>
    )
  }

  return (
    <div className="auth-card">
      <img src={LOGO_URL} alt="" className="auth-card-logo" />
      <p className="display-font auth-eyebrow">{appConfig.appName}</p>
      <h1 className="display-font">Verify your phone</h1>
      <p className="subtext">
        Codes expire and resend is rate-limited. We never show the OTP in this UI after delivery.
      </p>
      <form className="stack" onSubmit={(e) => void onSubmit(e)} noValidate>
        <div className="grid-2">
          <IconField id="verify-phone" label="Phone number" error={fieldErrors.phone} icon={<PhoneIcon />}>
            <IconTextInput id="verify-phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </IconField>
          <IconField id="verify-code" label="One-time code" error={fieldErrors.code} icon={<ShieldIcon />}>
            <IconTextInput
              id="verify-code"
              inputMode="numeric"
              autoComplete="one-time-code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
          </IconField>
        </div>
        <Button type="submit" className="btn-glow" disabled={busy}>
          {busy ? 'Verifying…' : 'Activate account'}
        </Button>
      </form>
      <Button
        type="button"
        variant="secondary"
        disabled={cooldown > 0 || !phone}
        onClick={() => void onResend()}
      >
        {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend code'}
      </Button>
      <p className="subtext">
        <Link to="/login">Back to sign in</Link>
      </p>
    </div>
  )
}

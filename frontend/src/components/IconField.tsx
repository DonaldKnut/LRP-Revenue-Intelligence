import { useState, type InputHTMLAttributes, type ReactNode } from 'react'
import { EyeIcon, EyeOffIcon, LockIcon } from '@/components/icons'

export function IconField({
  id,
  label,
  hint,
  error,
  icon,
  children,
}: {
  id: string
  label: string
  hint?: string
  error?: string
  icon: ReactNode
  children: ReactNode
}) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className={`icon-input ${error ? 'has-error' : ''}`}>
        <span className="icon-input-glyph" aria-hidden>
          {icon}
        </span>
        {children}
      </div>
      {hint && !error ? <p className="field-hint">{hint}</p> : null}
      {error ? (
        <p className="field-error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  )
}

export function IconTextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input className="input icon-input-control" {...props} />
}

type PasswordFieldProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'type' | 'id'
> & {
  id: string
  label?: string
  error?: string
}

export function PasswordField({
  id,
  label = 'Password',
  error,
  ...inputProps
}: PasswordFieldProps) {
  const [visible, setVisible] = useState(false)

  return (
    <IconField id={id} label={label} error={error} icon={<LockIcon />}>
      <IconTextInput
        id={id}
        type={visible ? 'text' : 'password'}
        {...inputProps}
      />
      <button
        type="button"
        className="password-toggle"
        aria-label={visible ? 'Hide password' : 'Show password'}
        aria-pressed={visible}
        onClick={() => setVisible((v) => !v)}
      >
        {visible ? <EyeOffIcon /> : <EyeIcon />}
      </button>
    </IconField>
  )
}

import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
} from 'react'
import clsx from 'clsx'

const BUTTON_VARIANTS = {
  primary: 'border border-transparent bg-brand text-white hover:bg-brand-strong',
  secondary:
    'border border-brand/30 bg-transparent text-brand-strong hover:bg-brand/5 dark:border-gold/40 dark:text-gold dark:hover:bg-gold/10',
  ghost:
    'border border-transparent bg-transparent text-stone-600 hover:bg-stone-100 hover:text-stone-900 dark:text-night-200 dark:hover:bg-night-800 dark:hover:text-night-50',
  danger: 'border border-transparent bg-rose-600 text-white hover:bg-rose-700',
} as const

export function Button({
  variant = 'primary',
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof BUTTON_VARIANTS
}) {
  return (
    <button
      className={clsx(
        'inline-flex items-center justify-center gap-2 rounded-md px-4 py-2.5 text-sm font-medium tracking-tight transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold disabled:cursor-not-allowed disabled:opacity-50',
        BUTTON_VARIANTS[variant],
        className,
      )}
      {...props}
    />
  )
}

export function Field({
  label,
  hint,
  error,
  id,
  children,
}: {
  label: string
  hint?: string
  error?: string
  id: string
  children: ReactNode
}) {
  return (
    <div className="space-y-1.5">
      <label
        htmlFor={id}
        className="block text-sm font-medium text-stone-700 dark:text-night-200"
      >
        {label}
      </label>
      {children}
      {hint && !error ? (
        <p className="text-xs text-stone-500 dark:text-night-400">{hint}</p>
      ) : null}
      {error ? (
        <p
          role="alert"
          className="text-xs font-medium text-rose-600 dark:text-rose-400"
        >
          {error}
        </p>
      ) : null}
    </div>
  )
}

export function TextInput({
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={clsx(
        'w-full rounded-md border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-brand/40 dark:border-night-600 dark:bg-night-900 dark:text-night-100 dark:placeholder:text-night-400 dark:focus:ring-gold/40',
        className,
      )}
      {...props}
    />
  )
}

const BANNER_TONES = {
  info: 'border-sky-200 bg-sky-50 text-sky-900 dark:border-sky-500/25 dark:bg-sky-500/10 dark:text-sky-100',
  success:
    'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-500/25 dark:bg-emerald-500/10 dark:text-emerald-100',
  warning:
    'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-100',
  danger:
    'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-100',
} as const

export function Banner({
  tone = 'info',
  title,
  children,
}: {
  tone?: keyof typeof BANNER_TONES
  title?: string
  children: ReactNode
}) {
  return (
    <div
      role="status"
      className={clsx('rounded-lg border px-3.5 py-3 text-sm', BANNER_TONES[tone])}
    >
      {title ? (
        <strong className="mb-0.5 block font-semibold">{title}</strong>
      ) : null}
      <div className="leading-relaxed">{children}</div>
    </div>
  )
}

export function Panel({
  title,
  subtitle,
  actions,
  children,
}: {
  title?: string
  subtitle?: string
  actions?: ReactNode
  children: ReactNode
}) {
  return (
    <section className="rounded-xl border border-stone-200 bg-white p-5 dark:border-night-700 dark:bg-night-850">
      {(title || actions) && (
        <header className="mb-4 flex items-start justify-between gap-3">
          <div className="space-y-1">
            {title ? (
              <h2 className="font-display text-lg font-semibold tracking-tight text-stone-900 dark:text-night-100">
                {title}
              </h2>
            ) : null}
            {subtitle ? (
              <p className="text-sm text-stone-500 dark:text-night-300">
                {subtitle}
              </p>
            ) : null}
          </div>
          {actions}
        </header>
      )}
      {children}
    </section>
  )
}

export function EmptyState({
  title,
  children,
}: {
  title: string
  children?: ReactNode
}) {
  return (
    <div className="rounded-lg border border-dashed border-stone-300 px-6 py-8 text-center dark:border-night-600">
      <h3 className="font-display text-base font-semibold text-stone-900 dark:text-night-100">
        {title}
      </h3>
      {children}
    </div>
  )
}

export function Spinner({ label = 'Loading' }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="inline-flex items-center gap-2 text-sm text-stone-600 dark:text-night-300"
    >
      <span
        aria-hidden
        className="h-4 w-4 animate-spin rounded-full border-2 border-stone-300 border-t-brand dark:border-night-600 dark:border-t-gold"
      />
      <span>{label}</span>
    </div>
  )
}

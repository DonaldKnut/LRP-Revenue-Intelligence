import { parsePhoneNumberFromString } from 'libphonenumber-js'

export function toE164(raw: string, defaultCountry: 'NG' = 'NG'): string {
  const phone = parsePhoneNumberFromString(raw.trim(), defaultCountry)
  if (!phone || !phone.isValid()) {
    throw new Error('Enter a valid phone number with country code')
  }
  return phone.format('E.164')
}

export function formatMoney(value: number, currency = 'NGN'): string {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(value)
}

export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(iso))
}

export function roleLabel(role: string): string {
  switch (role) {
    case 'platform_admin':
      return 'Platform admin'
    case 'agency_admin':
      return 'Agency admin'
    case 'agency_user':
      return 'Agency user'
    default:
      return role
  }
}

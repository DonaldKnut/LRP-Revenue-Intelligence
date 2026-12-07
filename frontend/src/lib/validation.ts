import { z } from 'zod'
import { parsePhoneNumberFromString } from 'libphonenumber-js'

const phoneSchema = z
  .string()
  .trim()
  .min(8, 'Enter a phone number')
  .superRefine((value, ctx) => {
    const phone = parsePhoneNumberFromString(value, 'NG')
    if (!phone || !phone.isValid()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Use a valid number with country code (E.164)',
      })
    }
  })
  .transform((value) => {
    const phone = parsePhoneNumberFromString(value, 'NG')!
    return phone.format('E.164')
  })

export const loginSchema = z.object({
  phone: phoneSchema,
  password: z.string().min(1, 'Password is required'),
})

export const registerSchema = z.object({
  firstName: z.string().trim().min(1, 'First name is required').max(120),
  lastName: z.string().trim().min(1, 'Last name is required').max(120),
  email: z
    .string()
    .trim()
    .email('Enter a valid email')
    .optional()
    .or(z.literal('')),
  phone: phoneSchema,
  password: z
    .string()
    .min(10, 'At least 10 characters')
    .regex(/^(?=.*[A-Za-z])(?=.*\d).+$/, 'Include letters and numbers'),
})

export const verifySchema = z.object({
  phone: phoneSchema,
  code: z
    .string()
    .trim()
    .min(4, 'Enter the verification code')
    .max(10, 'Code looks too long'),
})

export const chatQuestionSchema = z.object({
  question: z
    .string()
    .trim()
    .min(3, 'Ask a clearer revenue question')
    .max(1000, 'Keep questions under 1000 characters'),
})

export function zodFieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {}
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? 'form')
    if (!out[key]) out[key] = issue.message
  }
  return out
}

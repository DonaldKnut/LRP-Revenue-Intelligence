import { createContext, useContext } from 'react'
import type { ToastInput, ToastItem } from './types'

export type ToastApi = {
  push: (input: ToastInput) => string
  dismiss: (id: string) => void
  clear: () => void
  info: (message: string, title?: string) => string
  success: (message: string, title?: string) => string
  warning: (message: string, title?: string) => string
  error: (message: string, title?: string) => string
}

export const ToastContext = createContext<ToastApi | null>(null)

export function useToast(): ToastApi {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used within ToastProvider')
  return ctx
}

export type { ToastItem }

export type ToastTone = 'info' | 'success' | 'warning' | 'danger'

export type ToastInput = {
  title?: string
  message: string
  tone?: ToastTone
  durationMs?: number
}

export type ToastItem = Required<Pick<ToastInput, 'message' | 'tone' | 'durationMs'>> & {
  id: string
  title?: string
}

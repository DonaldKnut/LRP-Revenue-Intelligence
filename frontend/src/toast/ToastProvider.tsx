import { useCallback, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { ToastContext, type ToastApi } from './ToastContext'
import type { ToastInput, ToastItem, ToastTone } from './types'
import { ToastViewport } from './ToastViewport'

const DEFAULT_DURATION: Record<ToastTone, number> = {
  info: 4200,
  success: 3600,
  warning: 5200,
  danger: 6500,
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])
  const timers = useRef(new Map<string, number>())

  const dismiss = useCallback((id: string) => {
    const timer = timers.current.get(id)
    if (timer) {
      window.clearTimeout(timer)
      timers.current.delete(id)
    }
    setItems((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const push = useCallback(
    (input: ToastInput) => {
      const tone = input.tone ?? 'info'
      const id = crypto.randomUUID()
      const durationMs = input.durationMs ?? DEFAULT_DURATION[tone]
      const item: ToastItem = {
        id,
        title: input.title,
        message: input.message,
        tone,
        durationMs,
      }
      setItems((prev) => [...prev.slice(-4), item])
      if (durationMs > 0) {
        const timer = window.setTimeout(() => dismiss(id), durationMs)
        timers.current.set(id, timer)
      }
      return id
    },
    [dismiss],
  )

  const clear = useCallback(() => {
    timers.current.forEach((timer) => window.clearTimeout(timer))
    timers.current.clear()
    setItems([])
  }, [])

  const api = useMemo<ToastApi>(
    () => ({
      push,
      dismiss,
      clear,
      info: (message, title) => push({ message, title, tone: 'info' }),
      success: (message, title) => push({ message, title, tone: 'success' }),
      warning: (message, title) => push({ message, title, tone: 'warning' }),
      error: (message, title) => push({ message, title, tone: 'danger' }),
    }),
    [push, dismiss, clear],
  )

  return (
    <ToastContext.Provider value={api}>
      {children}
      <ToastViewport items={items} onDismiss={dismiss} />
    </ToastContext.Provider>
  )
}

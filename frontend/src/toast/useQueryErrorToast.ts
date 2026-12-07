import { useEffect, useRef } from 'react'
import { errorMessage } from './errorMessage'
import { useToast } from './ToastContext'

/** Fire a toast once when a React Query result enters an error state. */
export function useQueryErrorToast(
  error: unknown,
  isError: boolean,
  title = 'Request failed',
) {
  const toast = useToast()
  const lastKey = useRef<string | null>(null)

  useEffect(() => {
    if (!isError || !error) {
      lastKey.current = null
      return
    }
    const key = errorMessage(error, title)
    if (lastKey.current === key) return
    lastKey.current = key
    toast.error(key, title)
  }, [error, isError, title, toast])
}

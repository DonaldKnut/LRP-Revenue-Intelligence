import { appConfig } from './config'
import type { ApiErrorBody } from './types'
import {
  getAccessToken,
  getRefreshToken,
  setAccessToken,
  setRefreshToken,
  clearSession,
} from '@/auth/session'

export class ApiError extends Error {
  status: number
  body?: ApiErrorBody

  constructor(status: number, message: string, body?: ApiErrorBody) {
    super(message)
    this.status = status
    this.body = body
  }
}

type RequestOptions = {
  method?: string
  body?: unknown
  auth?: boolean
  signal?: AbortSignal
}

let refreshPromise: Promise<boolean> | null = null

async function refreshAccessToken(): Promise<boolean> {
  const refreshToken = getRefreshToken()
  if (!refreshToken) return false

  const res = await fetch(`${appConfig.apiBaseUrl}/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
  })

  if (!res.ok) {
    clearSession()
    return false
  }

  const data = (await res.json()) as {
    accessToken: string
    refreshToken: string
  }
  setAccessToken(data.accessToken)
  setRefreshToken(data.refreshToken)
  return true
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const { method = 'GET', body, auth = true, signal } = options

  const headers: Record<string, string> = {
    Accept: 'application/json',
  }
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }
  if (auth) {
    const token = getAccessToken()
    if (token) headers.Authorization = `Bearer ${token}`
  }

  const doFetch = () =>
    fetch(`${appConfig.apiBaseUrl}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    })

  let res = await doFetch()

  if (res.status === 401 && auth) {
    refreshPromise ??= refreshAccessToken().finally(() => {
      refreshPromise = null
    })
    const ok = await refreshPromise
    if (ok) {
      const token = getAccessToken()
      if (token) headers.Authorization = `Bearer ${token}`
      res = await doFetch()
    }
  }

  if (!res.ok) {
    let errBody: ApiErrorBody | undefined
    try {
      errBody = (await res.json()) as ApiErrorBody
    } catch {
      /* ignore */
    }
    throw new ApiError(
      res.status,
      errBody?.message ?? `Request failed (${res.status})`,
      errBody,
    )
  }

  if (res.status === 204) {
    return undefined as T
  }

  return (await res.json()) as T
}

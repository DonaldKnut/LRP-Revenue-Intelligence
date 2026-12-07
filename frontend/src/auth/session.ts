/**
 * Access token stays in memory. Refresh token uses sessionStorage
 * (cleared when the browser tab closes) — not localStorage.
 */
const REFRESH_KEY = 'lrp_ri_refresh'

let accessToken: string | null = null

export function getAccessToken(): string | null {
  return accessToken
}

export function setAccessToken(token: string | null): void {
  accessToken = token
}

export function getRefreshToken(): string | null {
  try {
    return sessionStorage.getItem(REFRESH_KEY)
  } catch {
    return null
  }
}

export function setRefreshToken(token: string | null): void {
  try {
    if (!token) {
      sessionStorage.removeItem(REFRESH_KEY)
    } else {
      sessionStorage.setItem(REFRESH_KEY, token)
    }
  } catch {
    // Private mode / blocked storage — session will not survive reload.
  }
}

export function clearSession(): void {
  accessToken = null
  setRefreshToken(null)
}

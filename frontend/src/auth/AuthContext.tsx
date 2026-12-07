import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { lrpApi } from '@/api/lrpApi'
import type { UserMe } from '@/api/types'
import {
  clearSession,
  getAccessToken,
  getRefreshToken,
  setAccessToken,
  setRefreshToken,
} from '@/auth/session'

type AuthContextValue = {
  user: UserMe | null
  loading: boolean
  isAuthenticated: boolean
  login: (phone: string, password: string) => Promise<void>
  logout: () => Promise<void>
  refreshProfile: () => Promise<void>
  acceptTokens: (accessToken: string, refreshToken: string) => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserMe | null>(null)
  const [loading, setLoading] = useState(true)

  const refreshProfile = useCallback(async () => {
    const me = await lrpApi.me()
    setUser(me)
  }, [])

  const acceptTokens = useCallback(
    async (accessToken: string, refreshToken: string) => {
      setAccessToken(accessToken)
      setRefreshToken(refreshToken)
      await refreshProfile()
    },
    [refreshProfile],
  )

  const login = useCallback(
    async (phone: string, password: string) => {
      const tokens = await lrpApi.login({ phone, password })
      await acceptTokens(tokens.accessToken, tokens.refreshToken)
    },
    [acceptTokens],
  )

  const logout = useCallback(async () => {
    const refresh = getRefreshToken()
    try {
      if (refresh) await lrpApi.logout(refresh)
    } catch {
      /* still clear local session */
    }
    clearSession()
    setUser(null)
  }, [])

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        if (!getAccessToken()) {
          const refresh = getRefreshToken()
          if (refresh) {
            const tokens = await lrpApi.refresh(refresh)
            if (cancelled) return
            setAccessToken(tokens.accessToken)
            setRefreshToken(tokens.refreshToken)
          }
        }
        if (getAccessToken() || getRefreshToken()) {
          await refreshProfile()
        }
      } catch {
        clearSession()
        if (!cancelled) setUser(null)
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [refreshProfile])

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated: Boolean(user),
      login,
      logout,
      refreshProfile,
      acceptTokens,
    }),
    [user, loading, login, logout, refreshProfile, acceptTokens],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}

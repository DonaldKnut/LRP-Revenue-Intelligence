/**
 * Frontend API surface for LRP Revenue Intelligence.
 * All calls hit `VITE_API_BASE_URL` (default https://lrp-revenue-api.onrender.com/api/v1).
 * Backend ownership: Nest routes under /api/v1 — wire CORS + auth there.
 */
import { apiRequest } from './client'
import type {
  AnalyticsQueryRequest,
  AnalyticsQueryResponse,
  AnomalyItem,
  DashboardSummary,
  ForecastItem,
  GeographyResponse,
  LoginRequest,
  RegisterRequest,
  RegisterResponse,
  TokenPair,
  UserMe,
  VerifyPhoneRequest,
  VerifyPhoneResponse,
} from './types'

export const lrpApi = {
  register(body: RegisterRequest) {
    return apiRequest<RegisterResponse>('/auth/register', {
      method: 'POST',
      body,
      auth: false,
    })
  },

  verifyPhone(body: VerifyPhoneRequest) {
    return apiRequest<VerifyPhoneResponse>('/auth/verify-phone', {
      method: 'POST',
      body,
      auth: false,
    })
  },

  resendCode(phone: string) {
    return apiRequest<{ message: string }>('/auth/resend-code', {
      method: 'POST',
      body: { phone },
      auth: false,
    })
  },

  login(body: LoginRequest) {
    return apiRequest<TokenPair>('/auth/login', {
      method: 'POST',
      body,
      auth: false,
    })
  },

  refresh(refreshToken: string) {
    return apiRequest<TokenPair>('/auth/refresh', {
      method: 'POST',
      body: { refreshToken },
      auth: false,
    })
  },

  logout(refreshToken: string) {
    return apiRequest<{ message: string }>('/auth/logout', {
      method: 'POST',
      body: { refreshToken },
      auth: false,
    })
  },

  me() {
    return apiRequest<UserMe>('/users/me')
  },

  dashboardSummary() {
    return apiRequest<DashboardSummary>('/dashboard/summary')
  },

  dashboardGeography() {
    return apiRequest<GeographyResponse>('/dashboard/geography')
  },

  analyticsQuery(body: AnalyticsQueryRequest) {
    return apiRequest<AnalyticsQueryResponse>('/analytics/query', {
      method: 'POST',
      body,
    })
  },

  /** Public guest path — demo agency, throttled, same allowlisted pipeline. */
  guestAnalyticsQuery(body: AnalyticsQueryRequest) {
    return apiRequest<AnalyticsQueryResponse>('/analytics/guest-query', {
      method: 'POST',
      body,
      auth: false,
    })
  },

  forecasts(metricId?: string) {
    const q = metricId ? `?metricId=${encodeURIComponent(metricId)}` : ''
    return apiRequest<{ items: ForecastItem[] }>(`/analytics/forecasts${q}`)
  },

  anomalies(metricId?: string) {
    const q = metricId ? `?metricId=${encodeURIComponent(metricId)}` : ''
    return apiRequest<{ items: AnomalyItem[] }>(`/analytics/anomalies${q}`)
  },
}

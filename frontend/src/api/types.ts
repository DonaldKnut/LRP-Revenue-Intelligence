export type UserRole = 'platform_admin' | 'agency_admin' | 'agency_user'

export type AnalyticsResultKind = 'result' | 'clarification' | 'unsupported'

export interface ApiErrorBody {
  statusCode: number
  message: string
  error?: string
  timestamp?: string
}

export interface RegisterRequest {
  phone: string
  firstName: string
  lastName: string
  email?: string
  agencyId: string
  password: string
}

export interface RegisterResponse {
  userId: string
  phoneE164: string
  status: string
  message: string
  /** Present when the API activates the account without OTP (demo/local). */
  demoVerificationBypassed?: boolean
  accessToken?: string
  refreshToken?: string
  tokenType?: string
  expiresIn?: number
  payeProfileId?: string
}

export interface VerifyPhoneRequest {
  phone: string
  code: string
}

export interface VerifyPhoneResponse {
  userId: string
  status: string
  payeProfileId: string
  payeDisclaimer: string
}

export interface LoginRequest {
  phone: string
  password: string
}

export interface TokenPair {
  accessToken: string
  refreshToken: string
  tokenType: string
  expiresIn: number
  user?: {
    id: string
    role: UserRole
    agencyId: string
    phoneE164: string
  }
}

export interface UserMe {
  id: string
  phoneE164: string
  firstName: string
  lastName: string
  email: string | null
  role: UserRole
  status: string
  agency: {
    id: string
    code?: string
    name?: string
  }
  payeProfile: {
    profileId: string
    issuerMode: string
    issuedAt: string
    disclaimer: string
  } | null
  geographicPermissions: Array<{
    geographicUnitId: string
    code?: string
    name?: string
    level?: string
    includeDescendants: boolean
  }>
  whatsappLinked: boolean
  phoneVerifiedAt: string | null
  createdAt: string
}

export interface DashboardSummary {
  agencyId: string
  kpis: Array<{
    id: string
    label: string
    value: number
    currency?: string
    isForecast: boolean
  }>
  geographyScope: { mode: string; unitCount?: number }
  dataSource: {
    kind: string
    label: string
    freshnessAsOf: string
  }
  caveats: string[]
}

export interface GeographyResponse {
  aggregationThreshold: number
  units: Array<{
    id: string
    code: string
    name: string
    level: string
    parentId: string | null
    totalRevenue: number
    collectionCount: number
  }>
  dataSource: {
    kind: string
    label: string
    freshnessAsOf: string
  }
  caveats: string[]
}

export interface AnalyticsQueryRequest {
  question: string
  geographicUnitIds?: string[]
}

export interface AnalyticsResponseLink {
  id: string
  label: string
  href: string
  kind: 'official' | 'app' | 'help'
  description?: string
}

export interface AnalyticsResponseSuggestion {
  id: string
  label: string
  prompt: string
}

export interface AnalyticsQueryResponse {
  kind: AnalyticsResultKind
  clarificationQuestion?: string
  message?: string
  metricId?: string
  explanation?: string
  /** Guest asked for personal/record-driven info — UI should prompt sign-in. */
  requiresAuth?: boolean
  links?: AnalyticsResponseLink[]
  suggestions?: AnalyticsResponseSuggestion[]
  timeRange?: { startDate: string; endDate: string }
  dataSource?: {
    kind: string
    label: string
    freshnessAsOf: string
  }
  disclosure?: {
    minAggregationCount: number
    suppressedForDisclosure: boolean
  }
  result?: {
    rows: Record<string, unknown>[]
    rowCount: number
  }
  caveats?: string[]
}

export interface ForecastItem {
  runId: string
  metricId: string
  method: string
  modelVersion: string
  period: { start: string; end: string }
  projectedValue: number | null
  confidenceInterval: { low: number; high: number } | null
  isForecast: true
  caveats: string[]
  generatedAt: string
}

export interface AnomalyItem {
  runId: string
  metricId: string
  method: string
  modelVersion: string
  severity: string
  period: { start: string; end: string }
  observedValue: number | null
  expectedRange: { low: number; high: number } | null
  isForecast: false
  caveats: string[]
  generatedAt: string
}

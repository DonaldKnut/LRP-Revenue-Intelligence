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

/** Clearly marked mock adapter matching the backend contract. Fictional data only. */
const mockUser: UserMe = {
  id: 'mock-user-1',
  phoneE164: '+2348012345678',
  firstName: 'Demo',
  lastName: 'Analyst',
  email: 'demo.analyst@example.com',
  role: 'agency_admin',
  status: 'active',
  agency: {
    id: '00000000-0000-4000-8000-000000000001',
    code: 'DEMO-AGENCY',
    name: 'Demo Revenue Agency',
  },
  payeProfile: {
    profileId: 'LRP-PAYE-2026-DEMO001',
    issuerMode: 'internal',
    issuedAt: new Date().toISOString(),
    disclaimer:
      'System-issued profile ID; not an official tax identifier.',
  },
  geographicPermissions: [
    {
      geographicUnitId: 'demo-lga-1',
      code: 'LGA-DEMO-01',
      name: 'Demo LGA',
      level: 'lga',
      includeDescendants: true,
    },
  ],
  whatsappLinked: false,
  phoneVerifiedAt: new Date().toISOString(),
  createdAt: new Date().toISOString(),
}

export const mockApi = {
  async register(body: RegisterRequest): Promise<RegisterResponse> {
    return {
      userId: 'mock-user-1',
      phoneE164: body.phone.startsWith('+') ? body.phone : `+${body.phone}`,
      status: 'active',
      message: 'Registration successful. Phone verification skipped for demo.',
      demoVerificationBypassed: true,
      accessToken: 'mock-access-token',
      refreshToken: 'mock-refresh-token',
      tokenType: 'Bearer',
      expiresIn: 900,
      payeProfileId: 'LRP-PAYE-2026-DEMO001',
    }
  },

  async verifyPhone(_body: VerifyPhoneRequest): Promise<VerifyPhoneResponse> {
    return {
      userId: 'mock-user-1',
      status: 'active',
      payeProfileId: 'LRP-PAYE-2026-DEMO001',
      payeDisclaimer:
        'This identifier is system-issued for LRP Revenue Intelligence and is not an official tax identifier.',
    }
  },

  async resendCode(): Promise<{ message: string }> {
    return { message: 'If eligible, a new code has been sent.' }
  },

  async login(_body: LoginRequest): Promise<TokenPair> {
    return {
      accessToken: 'mock-access-token',
      refreshToken: 'mock-refresh-token',
      tokenType: 'Bearer',
      expiresIn: 900,
      user: {
        id: mockUser.id,
        role: mockUser.role,
        agencyId: mockUser.agency.id,
        phoneE164: mockUser.phoneE164,
      },
    }
  },

  async refresh(): Promise<TokenPair> {
    return this.login({ phone: '', password: '' })
  },

  async logout(): Promise<{ message: string }> {
    return { message: 'Logged out' }
  },

  async me(): Promise<UserMe> {
    return mockUser
  },

  async dashboardSummary(): Promise<DashboardSummary> {
    return {
      agencyId: mockUser.agency.id,
      kpis: [
        {
          id: 'total_revenue_30d',
          label: 'Total revenue (30d)',
          value: 20800000,
          currency: 'NGN',
          isForecast: false,
        },
        {
          id: 'collections_30d',
          label: 'Collections (30d)',
          value: 730,
          isForecast: false,
        },
        {
          id: 'avg_payment_30d',
          label: 'Average payment (30d)',
          value: 24500,
          currency: 'NGN',
          isForecast: false,
        },
      ],
      geographyScope: { mode: 'restricted', unitCount: 1 },
      dataSource: {
        kind: 'reporting',
        label: 'Mock reporting layer',
        freshnessAsOf: new Date().toISOString(),
      },
      caveats: [
        'Figures reflect authorized geography only.',
        'Forecasts are never included in observed KPI cards.',
      ],
    }
  },

  async dashboardGeography(): Promise<GeographyResponse> {
    return {
      aggregationThreshold: 5,
      units: [
        {
          id: 'demo-lga-1',
          code: 'LGA-DEMO-01',
          name: 'Demo LGA',
          level: 'lga',
          parentId: null,
          totalRevenue: 12500000,
          collectionCount: 420,
        },
        {
          id: 'demo-ward-1',
          code: 'WARD-DEMO-01',
          name: 'Demo Ward',
          level: 'ward',
          parentId: 'demo-lga-1',
          totalRevenue: 4200000,
          collectionCount: 140,
        },
      ],
      dataSource: {
        kind: 'reporting',
        label: 'Mock reporting layer',
        freshnessAsOf: new Date().toISOString(),
      },
      caveats: ['Unauthorized geography is excluded by the API.'],
    }
  },

  async analyticsQuery(
    body: AnalyticsQueryRequest,
  ): Promise<AnalyticsQueryResponse> {
    const q = body.question.toLowerCase()
    if (q.includes('salary') || q.includes('who')) {
      return {
        kind: 'unsupported',
        message: 'This question is outside the approved analytics catalog.',
      }
    }
    if (q.trim().length < 8) {
      return {
        kind: 'clarification',
        clarificationQuestion:
          'Did you mean total revenue, revenue by LGA, or collection count?',
      }
    }
    return {
      kind: 'result',
      metricId: 'total_revenue',
      explanation: 'Mapped to total revenue from the approved catalog.',
      timeRange: {
        startDate: new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10),
        endDate: new Date().toISOString().slice(0, 10),
      },
      dataSource: {
        kind: 'reporting',
        label: 'Mock reporting layer',
        freshnessAsOf: new Date().toISOString(),
      },
      disclosure: { minAggregationCount: 5, suppressedForDisclosure: false },
      result: {
        rows: [{ totalRevenue: 20800000, collectionCount: 730 }],
        rowCount: 1,
      },
      caveats: ['Results limited to your authorized scope.'],
    }
  },

  async forecasts(): Promise<{ items: ForecastItem[] }> {
    return {
      items: [
        {
          runId: 'demo-forecast-1',
          metricId: 'total_revenue',
          method: 'seasonal_naive',
          modelVersion: '0.1.0',
          period: {
            start: new Date().toISOString().slice(0, 10),
            end: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
          },
          projectedValue: 22000000,
          confidenceInterval: { low: 18000000, high: 26000000 },
          isForecast: true,
          caveats: ['This is a model projection, not an observed fact.'],
          generatedAt: new Date().toISOString(),
        },
      ],
    }
  },

  async anomalies(): Promise<{ items: AnomalyItem[] }> {
    return {
      items: [
        {
          runId: 'demo-anomaly-1',
          metricId: 'total_revenue',
          method: 'zscore_rolling_28d',
          modelVersion: '0.1.0',
          severity: 'medium',
          period: {
            start: new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10),
            end: new Date().toISOString().slice(0, 10),
          },
          observedValue: 900000,
          expectedRange: { low: 1200000, high: 2500000 },
          isForecast: false,
          caveats: [
            'Anomaly scores are statistical signals, not confirmed incidents.',
          ],
          generatedAt: new Date().toISOString(),
        },
      ],
    }
  },
}

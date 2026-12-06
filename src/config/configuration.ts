export default () => ({
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: parseInt(process.env.PORT ?? '3000', 10),
  apiPrefix: process.env.API_PREFIX ?? 'api/v1',
  app: {
    name: process.env.APP_NAME ?? 'LRP Revenue Intelligence',
    publicUrl: process.env.APP_PUBLIC_URL ?? 'http://localhost:3000',
  },
  demo: {
    /** Agency used as the read-only scope for public guest chat. */
    agencyId:
      process.env.DEMO_AGENCY_ID ?? '00000000-0000-4000-8000-000000000001',
  },
  database: {
    // mssql (production blueprint) | postgres (portable local/dev target)
    type: (process.env.DB_TYPE ?? 'mssql').toLowerCase(),
    host: process.env.DB_HOST ?? 'localhost',
    port: parseInt(
      process.env.DB_PORT ??
        ((process.env.DB_TYPE ?? 'mssql').toLowerCase() === 'postgres'
          ? '5432'
          : '1433'),
      10,
    ),
    username: process.env.DB_USERNAME ?? 'lrp_app',
    password: process.env.DB_PASSWORD ?? '',
    database: process.env.DB_NAME ?? 'lrp_revenue',
    url: process.env.DB_URL,
    ssl: process.env.DB_SSL === 'true',
    encrypt: process.env.DB_ENCRYPT !== 'false',
    trustServerCertificate: process.env.DB_TRUST_CERT === 'true',
    logging: process.env.DB_LOGGING === 'true',
    // SQL Server keeps migrations in control; Postgres local dev uses synchronize.
    synchronize:
      process.env.DB_SYNCHRONIZE != null
        ? process.env.DB_SYNCHRONIZE === 'true'
        : (process.env.DB_TYPE ?? 'mssql').toLowerCase() === 'postgres' &&
          (process.env.NODE_ENV ?? 'development') !== 'production',
  },
  reportingDb: {
    host: process.env.REPORTING_DB_HOST ?? 'localhost',
    port: parseInt(process.env.REPORTING_DB_PORT ?? '1433', 10),
    username: process.env.REPORTING_DB_USERNAME ?? 'lrp_readonly',
    password: process.env.REPORTING_DB_PASSWORD ?? '',
    database: process.env.REPORTING_DB_NAME ?? 'lrp_reporting',
    encrypt: process.env.REPORTING_DB_ENCRYPT !== 'false',
    trustServerCertificate: process.env.REPORTING_DB_TRUST_CERT === 'true',
    enabled: process.env.REPORTING_DB_ENABLED !== 'false',
  },
  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET ?? 'dev-access-secret-change-me',
    refreshSecret:
      process.env.JWT_REFRESH_SECRET ?? 'dev-refresh-secret-change-me',
    accessTtlSeconds: parseInt(process.env.JWT_ACCESS_TTL_SECONDS ?? '900', 10),
    refreshTtlSeconds: parseInt(
      process.env.JWT_REFRESH_TTL_SECONDS ?? '604800',
      10,
    ),
  },
  otp: {
    length: parseInt(process.env.OTP_LENGTH ?? '6', 10),
    ttlSeconds: parseInt(process.env.OTP_TTL_SECONDS ?? '600', 10),
    maxAttempts: parseInt(process.env.OTP_MAX_ATTEMPTS ?? '5', 10),
    resendCooldownSeconds: parseInt(
      process.env.OTP_RESEND_COOLDOWN_SECONDS ?? '60',
      10,
    ),
    maxSendsPerHour: parseInt(process.env.OTP_MAX_SENDS_PER_HOUR ?? '5', 10),
  },
  paye: {
    /** Provisional system-issued profile ID prefix. Not an official tax ID. */
    idPrefix: process.env.PAYE_ID_PREFIX ?? 'LRP-PAYE',
    issuerMode: process.env.PAYE_ISSUER_MODE ?? 'internal',
  },
  throttle: {
    ttlMs: parseInt(process.env.THROTTLE_TTL_MS ?? '60000', 10),
    limit: parseInt(process.env.THROTTLE_LIMIT ?? '100', 10),
    authLimit: parseInt(process.env.THROTTLE_AUTH_LIMIT ?? '20', 10),
  },
  redis: {
    host: process.env.REDIS_HOST ?? 'localhost',
    port: parseInt(process.env.REDIS_PORT ?? '6379', 10),
    password: process.env.REDIS_PASSWORD ?? undefined,
  },
  queue: {
    enabled: process.env.QUEUE_ENABLED !== 'false',
  },
  secrets: {
    provider: process.env.SECRETS_PROVIDER ?? 'env',
    awsRegion: process.env.AWS_REGION,
    awsSecretId: process.env.AWS_SECRET_ID,
  },
  llm: {
    provider: process.env.LLM_PROVIDER ?? 'stub',
    apiKey: process.env.LLM_API_KEY,
    baseUrl: process.env.LLM_BASE_URL,
    model: process.env.LLM_MODEL ?? 'gpt-4o-mini',
    allowPii: process.env.LLM_ALLOW_PII === 'true',
  },
  sms: {
    provider: process.env.SMS_PROVIDER ?? 'stub',
    fromNumber: process.env.SMS_FROM_NUMBER,
  },
  whatsapp: {
    verifyToken: process.env.WHATSAPP_VERIFY_TOKEN ?? '',
    appSecret: process.env.WHATSAPP_APP_SECRET ?? '',
    accessToken: process.env.WHATSAPP_ACCESS_TOKEN ?? '',
    phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID ?? '',
    apiVersion: process.env.WHATSAPP_API_VERSION ?? 'v21.0',
    // auto | meta | stub — auto picks Meta only when real creds are present.
    sender: (process.env.WHATSAPP_SENDER ?? 'auto').toLowerCase(),
    // Require the sender's number to be linked to an account before answering.
    linkRequired: process.env.WHATSAPP_LINK_REQUIRED !== 'false',
    // Where the linking instructions point (frontend app URL).
    linkUrl: process.env.WHATSAPP_LINK_URL ?? 'http://localhost:5173/app',
  },
  geography: {
    minAggregationCount: parseInt(
      process.env.GEO_MIN_AGGREGATION_COUNT ?? '5',
      10,
    ),
  },
  ebs: {
    adapter: process.env.EBS_ADAPTER ?? 'stub',
    baseUrl: process.env.EBS_BASE_URL,
    apiKey: process.env.EBS_API_KEY,
  },
});
export default () => ({
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: parseInt(process.env.PORT ?? '3000', 10),
  apiPrefix: process.env.API_PREFIX ?? 'api/v1',
  app: {
    name: process.env.APP_NAME ?? 'LRP Revenue Intelligence',
    publicUrl: process.env.APP_PUBLIC_URL ?? 'http://localhost:3000',
  },
  database: {
    /** postgres | mssql — inferred from DB_CONNECTION_STRING when omitted */
    type: process.env.DB_TYPE ?? '',
    host: process.env.DB_HOST ?? 'localhost',
    port: parseInt(process.env.DB_PORT ?? '1433', 10),
    username: process.env.DB_USERNAME ?? 'lrp_app',
    password: process.env.DB_PASSWORD ?? '',
    database: process.env.DB_NAME ?? 'lrp_revenue',
    /** sql = username/password; windows = LocalDB/Express trusted connection via msnodesqlv8 */
    authMode: process.env.DB_AUTH_MODE ?? 'sql',
    instanceName: process.env.DB_INSTANCE_NAME ?? '',
    connectionString:
      process.env.DB_CONNECTION_STRING?.trim() ||
      process.env.DATABASE_URL?.trim() ||
      '',
    encrypt: process.env.DB_ENCRYPT !== 'false',
    trustServerCertificate: process.env.DB_TRUST_CERT === 'true',
    logging: process.env.DB_LOGGING === 'true',
    /** Used for Neon/Postgres bootstrap in non-production */
    synchronize: process.env.DB_SYNCHRONIZE ?? '',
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
    /** stub | openai | azure | gemini | private */
    provider: process.env.LLM_PROVIDER ?? 'stub',
    apiKey: process.env.LLM_API_KEY,
    baseUrl: process.env.LLM_BASE_URL,
    model: process.env.LLM_MODEL ?? 'gemini-3.1-flash-lite',
    allowPii: process.env.LLM_ALLOW_PII === 'true',
  },
  demo: {
    /** Seeded demo agency used by public guest analytics */
    agencyId:
      process.env.DEMO_AGENCY_ID ?? '00000000-0000-4000-8000-000000000001',
  },
  auth: {
    /**
     * Demo/local helper: activate accounts on register and skip phone OTP.
     * Defaults on outside production; set AUTH_DEMO_SKIP_VERIFICATION=false to require OTP.
     */
    demoSkipVerification:
      process.env.AUTH_DEMO_SKIP_VERIFICATION === 'true' ||
      ((process.env.NODE_ENV ?? 'development') !== 'production' &&
        process.env.AUTH_DEMO_SKIP_VERIFICATION !== 'false'),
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
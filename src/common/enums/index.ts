export enum UserRole {
  PLATFORM_ADMIN = 'platform_admin',
  AGENCY_ADMIN = 'agency_admin',
  AGENCY_USER = 'agency_user',
}

export enum UserStatus {
  PENDING_PHONE_VERIFICATION = 'pending_phone_verification',
  ACTIVE = 'active',
  SUSPENDED = 'suspended',
  DEACTIVATED = 'deactivated',
}

export enum GeographicLevel {
  LGA = 'lga',
  WARD = 'ward',
  STREET = 'street',
}

export enum AuditAction {
  USER_REGISTERED = 'user.registered',
  PHONE_VERIFIED = 'user.phone_verified',
  LOGIN_SUCCESS = 'auth.login_success',
  LOGIN_FAILURE = 'auth.login_failure',
  TOKEN_REFRESHED = 'auth.token_refreshed',
  LOGOUT = 'auth.logout',
  PLATFORM_ADMIN_ACCESS = 'auth.platform_admin_access',
  ANALYTICS_QUERY = 'analytics.query',
  ANALYTICS_UNSUPPORTED = 'analytics.unsupported',
  DASHBOARD_VIEW = 'dashboard.view',
  WHATSAPP_LINKED = 'whatsapp.linked',
  WHATSAPP_QUERY = 'whatsapp.query',
  FORECAST_VIEW = 'analytics.forecast_view',
  ANOMALY_VIEW = 'analytics.anomaly_view',
  PAYE_PROFILE_ISSUED = 'paye.profile_issued',
}

export enum AnalyticsResultKind {
  RESULT = 'result',
  CLARIFICATION = 'clarification',
  UNSUPPORTED = 'unsupported',
}

export enum DataSourceKind {
  REPORTING = 'reporting',
  EBS = 'ebs',
  IMPORT = 'import',
  DERIVED = 'derived',
}
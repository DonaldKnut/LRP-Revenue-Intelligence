/**
 * Detects whether the app should talk to Postgres (Neon) or SQL Server.
 * Prefers an explicit DB_TYPE, otherwise sniffs the connection string.
 * On Render / production, defaults to Postgres so LocalDB never sneaks in.
 */
export function resolveConnectionString(
  connectionString = process.env.DB_CONNECTION_STRING ?? '',
): string {
  const primary = (connectionString || '').trim()
  if (primary) return primary
  return (process.env.DATABASE_URL ?? '').trim()
}

export function isRenderRuntime(): boolean {
  return (
    process.env.RENDER === 'true' ||
    Boolean(process.env.RENDER_SERVICE_ID) ||
    Boolean(process.env.RENDER_INSTANCE_ID)
  )
}

export function resolveDbType(
  connectionString = process.env.DB_CONNECTION_STRING ?? '',
  explicitType = process.env.DB_TYPE,
): 'postgres' | 'mssql' {
  const typed = (explicitType ?? '').trim().toLowerCase()
  const cs = resolveConnectionString(connectionString)

  if (typed === 'postgres' || typed === 'postgresql' || typed === 'neon') {
    return 'postgres'
  }
  // Note: do NOT treat bare "sql" as mssql — that collides with DB_AUTH_MODE=sql
  if (typed === 'mssql' || typed === 'sqlserver') {
    return 'mssql'
  }
  if (/^postgres(ql)?:\/\//i.test(cs)) {
    return 'postgres'
  }
  // Cloud / production: never fall back to LocalDB SQL Server
  if (isRenderRuntime() || (process.env.NODE_ENV ?? '') === 'production') {
    return 'postgres'
  }
  return 'mssql'
}

export function isPostgresDb(
  connectionString?: string,
  explicitType?: string,
): boolean {
  return resolveDbType(connectionString, explicitType) === 'postgres'
}

/**
 * Detects whether the app should talk to Postgres (Neon) or SQL Server.
 * Prefers an explicit DB_TYPE, otherwise sniffs the connection string.
 */
export function resolveDbType(
  connectionString = process.env.DB_CONNECTION_STRING ?? '',
  explicitType = process.env.DB_TYPE,
): 'postgres' | 'mssql' {
  const typed = (explicitType ?? '').trim().toLowerCase()
  if (typed === 'postgres' || typed === 'postgresql' || typed === 'neon') {
    return 'postgres'
  }
  if (typed === 'mssql' || typed === 'sqlserver' || typed === 'sql') {
    return 'mssql'
  }
  if (/^postgres(ql)?:\/\//i.test(connectionString)) {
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

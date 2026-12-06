/**
 * Dialect-aware column type aliases so the SAME entities run on:
 *  - SQL Server (production blueprint; docker-compose / Express), and
 *  - PostgreSQL (portable local/dev target on this machine).
 *
 * DB_TYPE must be loaded before entity decorators evaluate
 * (see src/config/load-env.ts, imported first by main.ts and data-source.ts).
 */
const dialect = (process.env.DB_TYPE ?? 'mssql').toLowerCase();

export const DATE_COLUMN_TYPE = (
  dialect === 'postgres' ? 'timestamp' : 'datetime2'
) as 'timestamp' | 'datetime2';

/** `varchar` + `text` are valid on both SQL Server and PostgreSQL. */
export const STRING_COLUMN_TYPE = 'varchar' as const;
export const TEXT_COLUMN_TYPE = 'text' as const;

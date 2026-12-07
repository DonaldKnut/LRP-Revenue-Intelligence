import { config as loadEnv } from 'dotenv'
import { isPostgresDb } from './db-dialect'

// Ensure .env is available before entity decorators evaluate.
loadEnv()

const pg = isPostgresDb()

/** Portable column helpers so entities work on Neon Postgres and SQL Server. */
export const Db = {
  str: (length: number) =>
    ({
      type: pg ? ('varchar' as const) : ('nvarchar' as const),
      length,
    }) as const,

  text: () =>
    pg
      ? ({ type: 'text' as const } as const)
      : ({ type: 'nvarchar' as const, length: 'max' as const } as const),

  bool: (defaults?: boolean) =>
    ({
      type: pg ? ('boolean' as const) : ('bit' as const),
      ...(defaults === undefined ? {} : { default: defaults }),
    }) as const,

  datetime: () =>
    ({
      type: pg ? ('timestamptz' as const) : ('datetime2' as const),
    }) as const,
}

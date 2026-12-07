import type { ConfigService } from '@nestjs/config'
import type { DataSourceOptions } from 'typeorm'
import {
  isRenderRuntime,
  resolveConnectionString,
  resolveDbType,
} from './db-dialect'
import * as entities from './entities'

const DEFAULT_LOCALDB_CS =
  'Driver={ODBC Driver 18 for SQL Server};Server=(localdb)\\MSSQLLocalDB;Database=lrp_revenue;Trusted_Connection=Yes;TrustServerCertificate=Yes;'

function buildPostgresOptions(input: {
  url: string
  logging: boolean
  synchronize: boolean
  migrations?: string[]
}): DataSourceOptions {
  return {
    type: 'postgres',
    url: input.url,
    ssl: { rejectUnauthorized: false },
    entities: Object.values(entities),
    synchronize: input.synchronize,
    logging: input.logging,
    ...(input.migrations ? { migrations: input.migrations } : {}),
  }
}

/**
 * Build TypeORM options for Neon Postgres or SQL Server / LocalDB.
 * - DB_TYPE=postgres | postgresql connection string → Neon/Postgres
 * - DB_AUTH_MODE=sql → SQL Server username/password
 * - DB_AUTH_MODE=windows → trusted connection via msnodesqlv8 (LocalDB / Express)
 */
export function buildTypeOrmOptions(
  config: ConfigService,
): DataSourceOptions {
  const database = config.get<string>('database.database') ?? 'lrp_revenue'
  const authMode = config.get<string>('database.authMode') ?? 'sql'
  const logging = config.get<boolean>('database.logging') ?? false
  const encrypt = config.get<boolean>('database.encrypt') !== false
  const trustServerCertificate =
    config.get<boolean>('database.trustServerCertificate') === true
  const connectionString = resolveConnectionString(
    config.get<string>('database.connectionString') ?? '',
  )
  const dbType = resolveDbType(
    connectionString,
    config.get<string>('database.type'),
  )
  const nodeEnv = config.get<string>('nodeEnv') ?? 'development'
  const synchronizeFlag = config.get<string>('database.synchronize') ?? ''
  // Explicit DB_SYNCHRONIZE=true allows one-time Neon/Render schema bootstrap.
  const synchronize =
    dbType === 'postgres' &&
    (synchronizeFlag === 'true' ||
      (nodeEnv !== 'production' && synchronizeFlag !== 'false'))

  // eslint-disable-next-line no-console
  console.log(
    `[db] type=${dbType} sync=${synchronize} render=${isRenderRuntime()} nodeEnv=${nodeEnv} hasUrl=${Boolean(connectionString)}`,
  )

  if (dbType === 'postgres') {
    if (!connectionString) {
      throw new Error(
        'Postgres required but DB_CONNECTION_STRING / DATABASE_URL is empty. In Render → Environment, set DB_TYPE=postgres and DB_CONNECTION_STRING to your Neon postgresql://… pooler URL.',
      )
    }
    return buildPostgresOptions({
      url: connectionString,
      logging,
      synchronize,
    })
  }

  // Production / Render must not silently fall back to LocalDB/SQL Server.
  if (nodeEnv === 'production' || isRenderRuntime()) {
    throw new Error(
      'Database resolved to mssql on Render/production. Set DB_TYPE=postgres and DB_CONNECTION_STRING to your Neon URL (postgresql://...).',
    )
  }

  if (authMode === 'windows') {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const driver = require('mssql/msnodesqlv8')
    const windowsCs =
      connectionString ||
      DEFAULT_LOCALDB_CS.replace('Database=lrp_revenue', `Database=${database}`)

    return {
      type: 'mssql',
      driver,
      database,
      entities: Object.values(entities),
      synchronize: false,
      logging,
      extra: {
        connectionString: windowsCs,
      },
      options: {
        trustedConnection: true,
        trustServerCertificate: true,
        encrypt,
      },
    } as DataSourceOptions
  }

  const instanceName = config.get<string>('database.instanceName') || undefined

  return {
    type: 'mssql',
    host: config.get<string>('database.host') ?? 'localhost',
    port: config.get<number>('database.port') ?? 1433,
    username: config.get<string>('database.username'),
    password: config.get<string>('database.password'),
    database,
    entities: Object.values(entities),
    synchronize: false,
    logging,
    options: {
      encrypt,
      trustServerCertificate,
      ...(instanceName ? { instanceName } : {}),
    },
  }
}

export function buildDataSourceEnvOptions(): DataSourceOptions {
  const database = process.env.DB_NAME ?? 'lrp_revenue'
  const authMode = process.env.DB_AUTH_MODE ?? 'sql'
  const encrypt = process.env.DB_ENCRYPT !== 'false'
  const trustServerCertificate = process.env.DB_TRUST_CERT === 'true'
  const connectionString = resolveConnectionString(
    process.env.DB_CONNECTION_STRING ?? '',
  )
  const dbType = resolveDbType(connectionString, process.env.DB_TYPE)
  const logging = process.env.DB_LOGGING === 'true'
  const synchronize =
    dbType === 'postgres' &&
    (process.env.DB_SYNCHRONIZE === 'true' ||
      ((process.env.NODE_ENV ?? 'development') !== 'production' &&
        process.env.DB_SYNCHRONIZE !== 'false'))

  if (dbType === 'postgres') {
    if (!connectionString) {
      throw new Error(
        'Postgres selected but DB_CONNECTION_STRING / DATABASE_URL is empty.',
      )
    }
    return buildPostgresOptions({
      url: connectionString,
      logging,
      synchronize,
      migrations: [__dirname + '/migrations/*{.ts,.js}'],
    })
  }

  if (authMode === 'windows') {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const driver = require('mssql/msnodesqlv8')
    const windowsCs =
      connectionString ||
      DEFAULT_LOCALDB_CS.replace('Database=lrp_revenue', `Database=${database}`)

    return {
      type: 'mssql',
      driver,
      database,
      entities: Object.values(entities),
      migrations: [__dirname + '/migrations/*{.ts,.js}'],
      synchronize: false,
      extra: {
        connectionString: windowsCs,
      },
      options: {
        trustedConnection: true,
        trustServerCertificate: true,
        encrypt,
      },
    } as DataSourceOptions
  }

  const instanceName = process.env.DB_INSTANCE_NAME || undefined

  return {
    type: 'mssql',
    host: process.env.DB_HOST ?? 'localhost',
    port: parseInt(process.env.DB_PORT ?? '1433', 10),
    username: process.env.DB_USERNAME ?? 'lrp_app',
    password: process.env.DB_PASSWORD ?? '',
    database,
    entities: Object.values(entities),
    migrations: [__dirname + '/migrations/*{.ts,.js}'],
    synchronize: false,
    options: {
      encrypt,
      trustServerCertificate,
      ...(instanceName ? { instanceName } : {}),
    },
  }
}

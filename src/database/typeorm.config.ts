import type { ConfigService } from '@nestjs/config';
import type { DataSourceOptions } from 'typeorm';
import * as entities from './entities';

const DEFAULT_LOCALDB_CS =
  'Driver={ODBC Driver 18 for SQL Server};Server=(localdb)\\MSSQLLocalDB;Database=lrp_revenue;Trusted_Connection=Yes;TrustServerCertificate=Yes;';

/**
 * Build TypeORM options for SQL Server / LocalDB.
 * - DB_AUTH_MODE=sql → username/password (Docker / full SQL Server)
 * - DB_AUTH_MODE=windows → trusted connection via msnodesqlv8 (LocalDB / Express)
 */
export function buildTypeOrmOptions(
  config: ConfigService,
): DataSourceOptions {
  const database = config.get<string>('database.database') ?? 'lrp_revenue';
  const authMode = config.get<string>('database.authMode') ?? 'sql';
  const logging = config.get<boolean>('database.logging') ?? false;
  const encrypt = config.get<boolean>('database.encrypt') !== false;
  const trustServerCertificate =
    config.get<boolean>('database.trustServerCertificate') === true;

  if (authMode === 'windows') {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const driver = require('mssql/msnodesqlv8');
    const connectionString =
      config.get<string>('database.connectionString') ||
      DEFAULT_LOCALDB_CS.replace('Database=lrp_revenue', `Database=${database}`);

    return {
      type: 'mssql',
      driver,
      database,
      entities: Object.values(entities),
      synchronize: false,
      logging,
      // TypeORM merges `extra` into the mssql ConnectionPool config.
      extra: {
        connectionString,
      },
      options: {
        trustedConnection: true,
        trustServerCertificate: true,
        encrypt,
      },
    } as DataSourceOptions;
  }

  const instanceName = config.get<string>('database.instanceName') || undefined;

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
  };
}

export function buildDataSourceEnvOptions(): DataSourceOptions {
  const database = process.env.DB_NAME ?? 'lrp_revenue';
  const authMode = process.env.DB_AUTH_MODE ?? 'sql';
  const encrypt = process.env.DB_ENCRYPT !== 'false';
  const trustServerCertificate = process.env.DB_TRUST_CERT === 'true';

  if (authMode === 'windows') {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const driver = require('mssql/msnodesqlv8');
    const connectionString =
      process.env.DB_CONNECTION_STRING ||
      DEFAULT_LOCALDB_CS.replace('Database=lrp_revenue', `Database=${database}`);

    return {
      type: 'mssql',
      driver,
      database,
      entities: Object.values(entities),
      migrations: [__dirname + '/migrations/*{.ts,.js}'],
      synchronize: false,
      extra: {
        connectionString,
      },
      options: {
        trustedConnection: true,
        trustServerCertificate: true,
        encrypt,
      },
    } as DataSourceOptions;
  }

  const instanceName = process.env.DB_INSTANCE_NAME || undefined;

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
  };
}

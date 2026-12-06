import 'reflect-metadata';
import '../config/load-env';
import { DataSource, DataSourceOptions } from 'typeorm';
import * as entities from './entities';

const dbType = (process.env.DB_TYPE ?? 'mssql').toLowerCase();
const isPostgres = dbType === 'postgres';
const nodeEnv = process.env.NODE_ENV ?? 'development';

const synchronize =
  process.env.DB_SYNCHRONIZE != null
    ? process.env.DB_SYNCHRONIZE === 'true'
    : isPostgres && nodeEnv !== 'production';

const common = {
  host: process.env.DB_HOST ?? 'localhost',
  port: parseInt(
    process.env.DB_PORT ?? (isPostgres ? '5432' : '1433'),
    10,
  ),
  username: process.env.DB_USERNAME ?? 'lrp_app',
  password: process.env.DB_PASSWORD ?? '',
  database: process.env.DB_NAME ?? 'lrp_revenue',
  entities: Object.values(entities),
  synchronize,
};

export const AppDataSource = isPostgres
  ? new DataSource({
      ...common,
      type: 'postgres',
      uuidExtension: 'pgcrypto',
      installExtensions: true,
      ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
    } as DataSourceOptions)
  : new DataSource({
      ...common,
      type: 'mssql',
      migrations: [__dirname + '/migrations/*{.ts,.js}'],
      options: {
        encrypt: process.env.DB_ENCRYPT !== 'false',
        trustServerCertificate: process.env.DB_TRUST_CERT === 'true',
      },
    } as DataSourceOptions);
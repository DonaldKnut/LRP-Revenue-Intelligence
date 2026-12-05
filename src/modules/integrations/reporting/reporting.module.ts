import { DynamicModule, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';

/**
 * Optional secondary read-only connection to the operational/reporting SQL Server.
 * Application code must use the allowlisted ReportingQueryExecutor only —
 * never arbitrary or model-generated SQL.
 */
@Module({})
export class ReportingModule {
  static register(): DynamicModule {
    const enabled = process.env.REPORTING_DB_ENABLED === 'true';
    if (!enabled) {
      return { module: ReportingModule };
    }

    return {
      module: ReportingModule,
      imports: [
        TypeOrmModule.forRootAsync({
          name: 'reporting',
          imports: [ConfigModule],
          inject: [ConfigService],
          useFactory: (config: ConfigService) => ({
            name: 'reporting',
            type: 'mssql' as const,
            host: config.get<string>('reportingDb.host'),
            port: config.get<number>('reportingDb.port'),
            username: config.get<string>('reportingDb.username'),
            password: config.get<string>('reportingDb.password'),
            database: config.get<string>('reportingDb.database'),
            autoLoadEntities: false,
            synchronize: false,
            logging: false,
            options: {
              encrypt: config.get<boolean>('reportingDb.encrypt'),
              trustServerCertificate: config.get<boolean>(
                'reportingDb.trustServerCertificate',
              ),
              readOnlyIntent: true,
            },
          }),
        }),
      ],
    };
  }
}
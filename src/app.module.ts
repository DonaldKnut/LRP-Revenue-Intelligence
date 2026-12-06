import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import configuration from './config/configuration';
import { validateEnv } from './config/env.validation';
import { AllExceptionsFilter } from './common/filters/http-exception.filter';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { RolesGuard } from './common/guards/roles.guard';
import { RedactedLoggingInterceptor } from './common/interceptors/logging.interceptor';
import * as entities from './database/entities';
import { AnalyticsModule } from './modules/analytics/analytics.module';
import { AuditModule } from './modules/audit/audit.module';
import { AuthModule } from './modules/auth/auth.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { GeographyModule } from './modules/geography/geography.module';
import { HealthModule } from './modules/health/health.module';
import { EbsModule } from './modules/integrations/ebs/ebs.module';
import { ReportingModule } from './modules/integrations/reporting/reporting.module';
import { QueueModule } from './modules/queue/queue.module';
import { SecretsModule } from './modules/secrets/secrets.module';
import { UsersModule } from './modules/users/users.module';
import { WhatsAppModule } from './modules/whatsapp/whatsapp.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
      validate: validateEnv,
    }),
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => [
        {
          ttl: config.get<number>('throttle.ttlMs') ?? 60000,
          limit: config.get<number>('throttle.limit') ?? 100,
        },
      ],
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const dbType = config.get<string>('database.type') ?? 'mssql';
        const common = {
          host: config.get<string>('database.host'),
          port: config.get<number>('database.port'),
          username: config.get<string>('database.username'),
          password: config.get<string>('database.password'),
          database: config.get<string>('database.database'),
          entities: Object.values(entities),
          synchronize: config.get<boolean>('database.synchronize') ?? false,
          logging: config.get<boolean>('database.logging') ?? false,
        };

        if (dbType === 'postgres') {
          return {
            ...common,
            type: 'postgres' as const,
            // gen_random_uuid() via trusted pgcrypto — avoids superuser uuid-ossp.
            uuidExtension: 'pgcrypto' as const,
            installExtensions: true,
            ssl: config.get<boolean>('database.ssl')
              ? { rejectUnauthorized: false }
              : false,
          };
        }

        return {
          ...common,
          type: 'mssql' as const,
          options: {
            encrypt: config.get<boolean>('database.encrypt'),
            trustServerCertificate: config.get<boolean>(
              'database.trustServerCertificate',
            ),
          },
        };
      },
    }),
    QueueModule.register(),
    ReportingModule.register(),
    SecretsModule,
    AuditModule,
    AuthModule,
    UsersModule,
    GeographyModule,
    DashboardModule,
    AnalyticsModule,
    WhatsAppModule,
    HealthModule,
    EbsModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
    { provide: APP_INTERCEPTOR, useClass: RedactedLoggingInterceptor },
  ],
})
export class AppModule {}
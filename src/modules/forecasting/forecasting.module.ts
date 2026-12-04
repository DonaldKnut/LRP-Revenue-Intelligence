import { BullModule } from '@nestjs/bullmq';
import { DynamicModule, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AnalyticsRun } from '../../database/entities';
import { GeographyModule } from '../geography/geography.module';
import {
  ANALYTICS_QUEUE,
  ForecastingProcessor,
} from './forecasting.processor';
import { ForecastingService } from './forecasting.service';

@Module({})
export class ForecastingModule {
  static register(): DynamicModule {
    const queueEnabled = process.env.QUEUE_ENABLED === 'true';

    const providers = queueEnabled
      ? [ForecastingService, ForecastingProcessor]
      : [ForecastingService];

    const imports = [
      GeographyModule,
      TypeOrmModule.forFeature([AnalyticsRun]),
      ...(queueEnabled
        ? [
            BullModule.registerQueueAsync({
              name: ANALYTICS_QUEUE,
              imports: [ConfigModule],
              inject: [ConfigService],
              useFactory: (config: ConfigService) => ({
                connection: {
                  host: config.get<string>('redis.host'),
                  port: config.get<number>('redis.port'),
                  password: config.get<string>('redis.password'),
                },
              }),
            }),
          ]
        : []),
    ];

    return {
      module: ForecastingModule,
      imports,
      providers,
      exports: [ForecastingService],
    };
  }
}
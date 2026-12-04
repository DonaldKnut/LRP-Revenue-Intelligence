import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DataFreshness } from '../../database/entities';
import { ForecastingModule } from '../forecasting/forecasting.module';
import { GeographyModule } from '../geography/geography.module';
import { AnalyticsController } from './analytics.controller';
import { AnalyticsService } from './analytics.service';
import { LLM_PORT } from './llm/llm.port';
import { StubLlmProvider } from './llm/stub-llm.provider';
import { ReportingQueryExecutor } from './query/reporting-query.executor';

@Module({
  imports: [
    ConfigModule,
    TypeOrmModule.forFeature([DataFreshness]),
    GeographyModule,
    ForecastingModule.register(),
  ],
  controllers: [AnalyticsController],
  providers: [
    AnalyticsService,
    ReportingQueryExecutor,
    StubLlmProvider,
    {
      provide: LLM_PORT,
      inject: [ConfigService, StubLlmProvider],
      useFactory: (_config: ConfigService, stub: StubLlmProvider) => stub,
    },
  ],
  exports: [AnalyticsService],
})
export class AnalyticsModule {}
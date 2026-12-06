import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DataFreshness } from '../../database/entities';
import { ForecastingModule } from '../forecasting/forecasting.module';
import { GeographyModule } from '../geography/geography.module';
import { AnalyticsController } from './analytics.controller';
import { AnalyticsService } from './analytics.service';
import { LLM_PORT } from './llm/llm.port';
import { OpenAiCompatibleLlmProvider } from './llm/openai-compatible-llm.provider';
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
    OpenAiCompatibleLlmProvider,
    {
      provide: LLM_PORT,
      inject: [ConfigService, StubLlmProvider, OpenAiCompatibleLlmProvider],
      useFactory: (
        config: ConfigService,
        stub: StubLlmProvider,
        openai: OpenAiCompatibleLlmProvider,
      ) => {
        const provider = (
          config.get<string>('llm.provider') ?? 'stub'
        ).toLowerCase();
        if (
          provider === 'openai' ||
          provider === 'azure' ||
          provider === 'gemini' ||
          provider === 'private'
        ) {
          return openai;
        }
        return stub;
      },
    },
  ],
  exports: [AnalyticsService],
})
export class AnalyticsModule {}

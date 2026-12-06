import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DataFreshness } from '../../database/entities';
import { ForecastingModule } from '../forecasting/forecasting.module';
import { GeographyModule } from '../geography/geography.module';
import { AnalyticsController } from './analytics.controller';
import { AnalyticsService } from './analytics.service';
import { ChatService } from './chat/chat.service';
import { CHAT_LLM_PORT } from './llm/chat-llm.port';
import { GeminiChatLlmProvider } from './llm/gemini-chat-llm.provider';
import { StubChatLlmProvider } from './llm/stub-chat-llm.provider';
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
    ChatService,
    ReportingQueryExecutor,
    StubLlmProvider,
    {
      provide: LLM_PORT,
      inject: [ConfigService, StubLlmProvider],
      useFactory: (_config: ConfigService, stub: StubLlmProvider) => stub,
    },
    StubChatLlmProvider,
    GeminiChatLlmProvider,
    {
      provide: CHAT_LLM_PORT,
      inject: [ConfigService, StubChatLlmProvider, GeminiChatLlmProvider],
      useFactory: (
        config: ConfigService,
        stub: StubChatLlmProvider,
        gemini: GeminiChatLlmProvider,
      ) => {
        const provider = (
          config.get<string>('llm.provider') ?? 'stub'
        ).toLowerCase();
        if (provider === 'stub' || provider === 'none') {
          return stub;
        }
        return gemini.isConfigured() ? gemini : stub;
      },
    },
  ],
  exports: [AnalyticsService, ChatService],
})
export class AnalyticsModule {}
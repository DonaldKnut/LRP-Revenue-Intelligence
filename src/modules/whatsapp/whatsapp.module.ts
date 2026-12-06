import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  PhoneVerification,
  WhatsAppWebhookEvent,
} from '../../database/entities';
import { AnalyticsModule } from '../analytics/analytics.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { UsersModule } from '../users/users.module';
import { MetaWhatsAppSender } from './meta-whatsapp.sender';
import { StubWhatsAppSender } from './stub-whatsapp.sender';
import { WHATSAPP_PORT } from './whatsapp.port';
import { WhatsAppController } from './whatsapp.controller';
import { WhatsAppService } from './whatsapp.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([WhatsAppWebhookEvent, PhoneVerification]),
    UsersModule,
    AnalyticsModule,
    NotificationsModule,
  ],
  controllers: [WhatsAppController],
  providers: [
    WhatsAppService,
    StubWhatsAppSender,
    MetaWhatsAppSender,
    {
      provide: WHATSAPP_PORT,
      inject: [ConfigService, StubWhatsAppSender, MetaWhatsAppSender],
      useFactory: (
        config: ConfigService,
        stub: StubWhatsAppSender,
        meta: MetaWhatsAppSender,
      ) => {
        const sender = (
          config.get<string>('whatsapp.sender') ?? 'auto'
        ).toLowerCase();
        if (sender === 'stub') return stub;
        return meta.isConfigured() ? meta : stub;
      },
    },
  ],
})
export class WhatsAppModule {}

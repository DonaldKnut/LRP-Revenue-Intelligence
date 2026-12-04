import { Module } from '@nestjs/common';
import { SMS_PORT } from './sms.port';
import { StubSmsProvider } from './stub-sms.provider';

@Module({
  providers: [
    StubSmsProvider,
    {
      provide: SMS_PORT,
      useExisting: StubSmsProvider,
    },
  ],
  exports: [SMS_PORT],
})
export class NotificationsModule {}
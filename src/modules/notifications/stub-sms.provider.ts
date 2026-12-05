import { Injectable, Logger } from '@nestjs/common';
import { SmsPort } from './sms.port';

@Injectable()
export class StubSmsProvider implements SmsPort {
  private readonly logger = new Logger(StubSmsProvider.name);

  async sendOtp(phoneE164: string, _message: string): Promise<void> {
    // Never log OTP content.
    this.logger.log(`OTP dispatch simulated for ${phoneE164}`);
  }
}
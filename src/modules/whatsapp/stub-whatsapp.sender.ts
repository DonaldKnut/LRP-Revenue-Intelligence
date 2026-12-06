import { Injectable, Logger } from '@nestjs/common';
import { WhatsAppPort } from './whatsapp.port';

/** No-credential fallback: logs the outbound message so the loop is testable locally. */
@Injectable()
export class StubWhatsAppSender implements WhatsAppPort {
  readonly providerName = 'stub';
  private readonly logger = new Logger(StubWhatsAppSender.name);

  isConfigured(): boolean {
    return true;
  }

  async sendText(toE164: string, body: string): Promise<void> {
    this.logger.log(
      `[whatsapp:stub] -> ${toE164}: ${body.replace(/\s+/g, ' ').slice(0, 200)}`,
    );
  }
}

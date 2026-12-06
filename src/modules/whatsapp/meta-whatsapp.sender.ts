import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { WhatsAppPort } from './whatsapp.port';

const PLACEHOLDERS = new Set(['', 'replace-me', 'changeme', 'your-token']);

function usable(value: string | undefined): value is string {
  return Boolean(value) && !PLACEHOLDERS.has((value ?? '').toLowerCase());
}

/**
 * Meta WhatsApp Cloud API sender.
 * POST https://graph.facebook.com/{apiVersion}/{phoneNumberId}/messages
 */
@Injectable()
export class MetaWhatsAppSender implements WhatsAppPort {
  readonly providerName = 'meta';
  private readonly logger = new Logger(MetaWhatsAppSender.name);

  constructor(private readonly config: ConfigService) {}

  private get token(): string | undefined {
    return this.config.get<string>('whatsapp.accessToken') || undefined;
  }

  private get phoneNumberId(): string | undefined {
    return this.config.get<string>('whatsapp.phoneNumberId') || undefined;
  }

  private get apiVersion(): string {
    return this.config.get<string>('whatsapp.apiVersion') ?? 'v21.0';
  }

  isConfigured(): boolean {
    return usable(this.token) && usable(this.phoneNumberId);
  }

  async sendText(toE164: string, body: string): Promise<void> {
    if (!this.isConfigured()) {
      throw new Error('WhatsApp (Meta) is not configured');
    }
    const to = toE164.replace(/^\+/, '').replace(/\s+/g, '');
    const url =
      `https://graph.facebook.com/${this.apiVersion}/` +
      `${this.phoneNumberId}/messages`;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.token}`,
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to,
          type: 'text',
          text: { preview_url: true, body: body.slice(0, 4096) },
        }),
        signal: controller.signal,
      });
      if (!res.ok) {
        const detail = (await res.text()).slice(0, 300);
        throw new Error(`Meta WhatsApp ${res.status}: ${detail}`);
      }
    } finally {
      clearTimeout(timer);
    }
  }
}

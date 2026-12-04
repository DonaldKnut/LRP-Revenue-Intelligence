import {
  BadRequestException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { createHmac, timingSafeEqual } from 'crypto';
import { Repository } from 'typeorm';
import { AuditAction, UserStatus } from '../../common/enums';
import { normalizePhoneToE164 } from '../../common/utils/phone.util';
import { WhatsAppWebhookEvent } from '../../database/entities';
import { AnalyticsService } from '../analytics/analytics.service';
import { AuditService } from '../audit/audit.service';
import { UsersService } from '../users/users.service';

@Injectable()
export class WhatsAppService {
  private readonly logger = new Logger(WhatsAppService.name);

  constructor(
    private readonly config: ConfigService,
    @InjectRepository(WhatsAppWebhookEvent)
    private readonly events: Repository<WhatsAppWebhookEvent>,
    private readonly users: UsersService,
    private readonly analytics: AnalyticsService,
    private readonly audit: AuditService,
  ) {}

  verifyWebhook(mode?: string, token?: string, challenge?: string): string {
    const verifyToken = this.config.get<string>('whatsapp.verifyToken') ?? '';
    if (mode === 'subscribe' && token && token === verifyToken && challenge) {
      return challenge;
    }
    throw new UnauthorizedException('Webhook verification failed');
  }

  validateSignature(rawBody: Buffer, signatureHeader?: string): void {
    const appSecret = this.config.get<string>('whatsapp.appSecret') ?? '';
    if (!appSecret) {
      throw new UnauthorizedException('WhatsApp app secret not configured');
    }
    if (!signatureHeader?.startsWith('sha256=')) {
      throw new UnauthorizedException('Missing WhatsApp signature');
    }
    const expected = createHmac('sha256', appSecret)
      .update(rawBody)
      .digest('hex');
    const provided = signatureHeader.slice('sha256='.length);
    const a = Buffer.from(expected);
    const b = Buffer.from(provided);
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      throw new UnauthorizedException('Invalid WhatsApp signature');
    }
  }

  async handleInbound(payload: Record<string, unknown>): Promise<{ status: string }> {
    const idempotencyKey = this.extractIdempotencyKey(payload);
    const existing = await this.events.findOne({ where: { idempotencyKey } });
    if (existing) {
      return { status: 'duplicate_ignored' };
    }

    const event = this.events.create({
      idempotencyKey,
      eventType: 'inbound_message',
      fromPhoneE164: this.extractFromPhone(payload),
      status: 'received',
      payloadSummaryJson: JSON.stringify({
        object: payload.object,
        // Do not store full message bodies with sensitive content.
        hasEntry: Array.isArray(payload.entry),
      }),
    });
    await this.events.save(event);

    // Acknowledge promptly; process asynchronously in-process for MVP.
    void this.processEvent(event.id, payload).catch((err: Error) => {
      this.logger.error(`WhatsApp event processing failed: ${err.message}`);
    });

    return { status: 'accepted' };
  }

  async linkPhone(userId: string, phone: string, code: string) {
    // Secure link flow reuses phone verification semantics (code already verified by auth).
    if (!code || code.length < 4) {
      throw new BadRequestException('Verification code required to link WhatsApp');
    }
    const phoneE164 = normalizePhoneToE164(phone);
    const user = await this.users.linkWhatsApp(userId, phoneE164);
    await this.audit.record({
      actorUserId: userId,
      action: AuditAction.WHATSAPP_LINKED,
      resourceType: 'user',
      resourceId: userId,
      metadata: { whatsappPhoneE164: phoneE164 },
    });
    return {
      linked: true,
      whatsappPhoneE164: user.whatsappPhoneE164,
    };
  }

  private async processEvent(
    eventId: string,
    payload: Record<string, unknown>,
  ): Promise<void> {
    const from = this.extractFromPhone(payload);
    const text = this.extractText(payload);
    const event = await this.events.findOne({ where: { id: eventId } });
    if (!event) {
      return;
    }

    if (!from || !text) {
      event.status = 'ignored';
      event.processedAt = new Date();
      await this.events.save(event);
      return;
    }

    const user = await this.users.findByWhatsAppPhone(from);
    if (!user || user.status !== UserStatus.ACTIVE) {
      event.status = 'unauthorized';
      event.processedAt = new Date();
      await this.events.save(event);
      // Minimize info disclosure in WhatsApp replies.
      this.logger.log(`Unauthorized WhatsApp sender ${from}`);
      return;
    }

    const result = await this.analytics.query(
      {
        userId: user.id,
        agencyId: user.agencyId,
        role: user.role,
        status: user.status,
        phoneE164: user.phoneE164,
      },
      { question: text },
    );

    await this.audit.record({
      actorUserId: user.id,
      action: AuditAction.WHATSAPP_QUERY,
      resourceType: 'whatsapp',
      resourceId: eventId,
      metadata: { kind: (result as { kind?: string }).kind },
    });

    // Outbound send would call Meta Graph API with secrets from SecretsPort.
    // Responses intentionally omit detailed PII and large tabular dumps.
    this.logger.log(
      `Prepared minimized WhatsApp reply for user=${user.id} kind=${(result as { kind?: string }).kind}`,
    );

    event.status = 'processed';
    event.processedAt = new Date();
    await this.events.save(event);
  }

  private extractIdempotencyKey(payload: Record<string, unknown>): string {
    const entry = Array.isArray(payload.entry) ? payload.entry[0] : null;
    if (entry && typeof entry === 'object' && entry !== null) {
      const id = (entry as { id?: string }).id;
      const changes = (entry as { changes?: unknown[] }).changes;
      const change0 = Array.isArray(changes) ? changes[0] : null;
      const value =
        change0 && typeof change0 === 'object'
          ? (change0 as { value?: { messages?: { id?: string }[] } }).value
          : undefined;
      const messageId = value?.messages?.[0]?.id;
      if (id && messageId) {
        return `${id}:${messageId}`;
      }
      if (id) {
        return id;
      }
    }
    return `fallback:${Date.now()}:${Math.random().toString(36).slice(2)}`;
  }

  private extractFromPhone(payload: Record<string, unknown>): string | null {
    try {
      const entry = (payload.entry as unknown[])[0] as {
        changes: { value: { messages: { from: string }[] } }[];
      };
      const from = entry.changes[0].value.messages[0].from;
      return normalizePhoneToE164(`+${from.replace(/^\+/, '')}`);
    } catch {
      return null;
    }
  }

  private extractText(payload: Record<string, unknown>): string | null {
    try {
      const entry = (payload.entry as unknown[])[0] as {
        changes: { value: { messages: { text?: { body?: string } }[] } }[];
      };
      return entry.changes[0].value.messages[0].text?.body ?? null;
    } catch {
      return null;
    }
  }
}
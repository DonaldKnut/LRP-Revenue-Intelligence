import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { createHmac, timingSafeEqual } from 'crypto';
import { Repository } from 'typeorm';
import { AuditAction, UserStatus } from '../../common/enums';
import type { RequestUser } from '../../common/guards/jwt-auth.guard';
import { generateNumericOtp, sha256 } from '../../common/utils/crypto.util';
import { normalizePhoneToE164 } from '../../common/utils/phone.util';
import {
  PhoneVerification,
  WhatsAppWebhookEvent,
} from '../../database/entities';
import { ChatService } from '../analytics/chat/chat.service';
import { AuditService } from '../audit/audit.service';
import { SMS_PORT } from '../notifications/sms.port';
import type { SmsPort } from '../notifications/sms.port';
import { UsersService } from '../users/users.service';
import { formatWhatsAppReply } from './whatsapp.formatter';
import { WHATSAPP_PORT } from './whatsapp.port';
import type { WhatsAppPort } from './whatsapp.port';

export interface InboundResult {
  status: string;
  reply: string;
}

@Injectable()
export class WhatsAppService {
  private readonly logger = new Logger(WhatsAppService.name);

  constructor(
    private readonly config: ConfigService,
    @InjectRepository(WhatsAppWebhookEvent)
    private readonly events: Repository<WhatsAppWebhookEvent>,
    @InjectRepository(PhoneVerification)
    private readonly verifications: Repository<PhoneVerification>,
    private readonly users: UsersService,
    private readonly chat: ChatService,
    private readonly audit: AuditService,
    @Inject(SMS_PORT) private readonly sms: SmsPort,
    @Inject(WHATSAPP_PORT) private readonly sender: WhatsAppPort,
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
    if (!appSecret || appSecret === 'replace-me') {
      // Local/dev without a Meta app secret: skip HMAC (never in production).
      if ((this.config.get<string>('nodeEnv') ?? 'development') !== 'production') {
        return;
      }
    }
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

  /** Dev-only: run one inbound message through the full bot pipeline. */
  async simulateInbound(fromRaw: string, text: string): Promise<InboundResult> {
    if ((this.config.get<string>('nodeEnv') ?? 'development') === 'production') {
      throw new ForbiddenException('Simulator is disabled in production');
    }
    const from = normalizePhoneToE164(fromRaw);
    return this.handleMessage(from, text, null);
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
    if (!from) {
      event.status = 'no_sender';
      event.processedAt = new Date();
      await this.events.save(event);
      return;
    }
    const result = await this.handleMessage(from, text ?? '', eventId);
    event.status = result.status;
    event.processedAt = new Date();
    await this.events.save(event);
  }

  /** Core bot logic shared by the webhook and the dev simulator. */
  private async handleMessage(
    from: string,
    text: string,
    resourceId: string | null,
  ): Promise<InboundResult> {
    const body = text.trim();
    if (!body) {
      const reply =
        'Please send a text question, for example: "Explain PAYE remittance duties" or "Total revenue this month".';
      await this.send(from, reply);
      return { status: 'non_text', reply };
    }

    const user = await this.users.findByWhatsAppPhone(from);
    const linkRequired =
      this.config.get<boolean>('whatsapp.linkRequired') !== false;

    if (!user) {
      if (linkRequired) {
        const reply = this.linkingPrompt();
        await this.send(from, reply);
        return { status: 'linking_prompt', reply };
      }
      const guest = await this.chat.askGuest({ question: body });
      const reply = formatWhatsAppReply(guest);
      await this.send(from, reply);
      return { status: 'answered_guest', reply };
    }

    if (user.status !== UserStatus.ACTIVE) {
      const reply =
        'Your LRP account is not active yet. Please finish verification in the app, then message me again.';
      await this.send(from, reply);
      return { status: 'inactive', reply };
    }

    const userCtx: RequestUser = {
      userId: user.id,
      agencyId: user.agencyId,
      role: user.role,
      status: user.status,
      phoneE164: user.phoneE164,
    };

    let kind = 'result';
    let reply: string;
    try {
      const answer = await this.chat.askUser(userCtx, { question: body });
      kind = answer.kind;
      reply = formatWhatsAppReply(answer);
    } catch (err) {
      this.logger.error(`WhatsApp chat failed: ${(err as Error).message}`);
      reply =
        'Sorry, I could not process that just now. Please try again shortly.';
      await this.send(from, reply);
      return { status: 'error', reply };
    }

    await this.send(from, reply);
    await this.audit.record({
      actorUserId: user.id,
      action: AuditAction.WHATSAPP_QUERY,
      resourceType: 'whatsapp',
      resourceId,
      metadata: { kind },
    });
    return { status: 'answered', reply };
  }

  private async send(to: string, body: string): Promise<void> {
    try {
      await this.sender.sendText(to, body);
    } catch (err) {
      this.logger.error(
        `WhatsApp send failed to ${to}: ${(err as Error).message}`,
      );
    }
  }

  private linkingPrompt(): string {
    const url =
      this.config.get<string>('whatsapp.linkUrl') ??
      'http://localhost:5173/app';
    return [
      "This WhatsApp number isn't linked to an LRP account yet.",
      '',
      'To link it:',
      `1) Sign in at ${url}`,
      '2) Request a WhatsApp linking code for this number',
      '3) Send that code back to confirm',
      '',
      "Once linked, I'll answer Nigerian tax and your agency's revenue questions here.",
    ].join('\n');
  }

  async requestLink(userId: string, phone: string) {
    const phoneE164 = normalizePhoneToE164(phone);
    const length = this.config.get<number>('otp.length') ?? 6;
    const ttl = this.config.get<number>('otp.ttlSeconds') ?? 600;
    const maxAttempts = this.config.get<number>('otp.maxAttempts') ?? 5;
    const code = generateNumericOtp(length);

    const row = this.verifications.create({
      userId,
      phoneE164,
      codeHash: sha256(code),
      expiresAt: new Date(Date.now() + ttl * 1000),
      attemptCount: 0,
      maxAttempts,
      lastSentAt: new Date(),
      sendCount: 1,
      consumed: false,
      purpose: 'whatsapp_link',
    });
    await this.verifications.save(row);
    await this.sms.sendOtp(
      phoneE164,
      `Your LRP WhatsApp linking code expires in ${Math.floor(ttl / 60)} minutes.`,
    );

    const debugCode =
      this.config.get<string>('nodeEnv') === 'development' ? code : undefined;
    return {
      message: 'If eligible, a WhatsApp linking code has been sent.',
      ...(debugCode ? { debugCode } : {}),
    };
  }

  async linkPhone(userId: string, phone: string, code: string) {
    const phoneE164 = normalizePhoneToE164(phone);
    const verification = await this.verifications.findOne({
      where: {
        userId,
        phoneE164,
        purpose: 'whatsapp_link',
        consumed: false,
      },
      order: { createdAt: 'DESC' },
    });
    if (!verification) {
      throw new BadRequestException('Request a WhatsApp linking code first');
    }
    if (verification.expiresAt.getTime() < Date.now()) {
      throw new BadRequestException('Linking code expired');
    }
    if (verification.attemptCount >= verification.maxAttempts) {
      throw new ForbiddenException('Too many linking attempts');
    }

    verification.attemptCount += 1;
    await this.verifications.save(verification);

    if (sha256(code.trim()) !== verification.codeHash) {
      throw new UnauthorizedException('Invalid linking code');
    }

    verification.consumed = true;
    await this.verifications.save(verification);

    const user = await this.users.linkWhatsApp(userId, phoneE164);
    await this.audit.record({
      actorUserId: userId,
      action: AuditAction.WHATSAPP_LINKED,
      resourceType: 'user',
      resourceId: userId,
      metadata: { whatsappPhoneE164: phoneE164 },
    });
    return { linked: true, whatsappPhoneE164: user.whatsappPhoneE164 };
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
        changes: {
          value: {
            messages: {
              text?: { body?: string };
              button?: { text?: string };
              interactive?: {
                button_reply?: { title?: string };
                list_reply?: { title?: string };
              };
            }[];
          };
        }[];
      };
      const msg = entry.changes[0].value.messages[0];
      return (
        msg.text?.body ??
        msg.button?.text ??
        msg.interactive?.button_reply?.title ??
        msg.interactive?.list_reply?.title ??
        null
      );
    } catch {
      return null;
    }
  }
}

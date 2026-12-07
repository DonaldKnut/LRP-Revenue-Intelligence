import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { MoreThan, Repository } from 'typeorm';
import { AuditAction, UserRole, UserStatus } from '../../common/enums';
import {
  generateNumericOtp,
  generateOpaqueToken,
  sha256,
} from '../../common/utils/crypto.util';
import { normalizePhoneToE164 } from '../../common/utils/phone.util';
import {
  Agency,
  PhoneVerification,
  RefreshToken,
  User,
} from '../../database/entities';
import { AuditService } from '../audit/audit.service';
import { SMS_PORT } from '../notifications/sms.port';
import type { SmsPort } from '../notifications/sms.port';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { ResendCodeDto } from './dto/resend-code.dto';
import { VerifyPhoneDto } from './dto/verify-phone.dto';
import { PAYE_ISSUER_PORT } from './paye-issuer.port';
import type { PayeIssuerPort } from './paye-issuer.port';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(Agency) private readonly agencies: Repository<Agency>,
    @InjectRepository(PhoneVerification)
    private readonly verifications: Repository<PhoneVerification>,
    @InjectRepository(RefreshToken)
    private readonly refreshTokens: Repository<RefreshToken>,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly audit: AuditService,
    @Inject(SMS_PORT) private readonly sms: SmsPort,
    @Inject(PAYE_ISSUER_PORT) private readonly payeIssuer: PayeIssuerPort,
  ) {}

  async register(dto: RegisterDto) {
    const phoneE164 = normalizePhoneToE164(dto.phone);
    const existing = await this.users.findOne({ where: { phoneE164 } });
    if (existing) {
      throw new ConflictException('Phone number already registered');
    }

    const agency = await this.agencies.findOne({
      where: { id: dto.agencyId, isActive: true },
    });
    if (!agency) {
      throw new BadRequestException('Invalid or inactive agency');
    }

    const skipVerification = Boolean(
      this.config.get<boolean>('auth.demoSkipVerification'),
    );

    const passwordHash = await bcrypt.hash(dto.password, 12);
    const user = this.users.create({
      phoneE164,
      firstName: dto.firstName.trim(),
      lastName: dto.lastName.trim(),
      email: dto.email?.trim().toLowerCase() ?? null,
      passwordHash,
      role: UserRole.AGENCY_USER,
      status: skipVerification
        ? UserStatus.ACTIVE
        : UserStatus.PENDING_PHONE_VERIFICATION,
      agencyId: agency.id,
      phoneVerifiedAt: skipVerification ? new Date() : null,
    });
    await this.users.save(user);

    await this.audit.record({
      actorUserId: user.id,
      action: AuditAction.USER_REGISTERED,
      resourceType: 'user',
      resourceId: user.id,
      metadata: {
        agencyId: agency.id,
        demoVerificationBypassed: skipVerification,
      },
    });

    if (skipVerification) {
      const paye = await this.payeIssuer.issueProfileId(user.id);
      await this.audit.record({
        actorUserId: user.id,
        action: AuditAction.PHONE_VERIFIED,
        resourceType: 'user',
        resourceId: user.id,
        metadata: { demoVerificationBypassed: true },
      });
      await this.audit.record({
        actorUserId: user.id,
        action: AuditAction.PAYE_PROFILE_ISSUED,
        resourceType: 'paye_profile',
        resourceId: paye.profileId,
        metadata: {
          issuerMode: paye.issuerMode,
          note: 'System-issued profile ID; not an official tax identifier',
          demoVerificationBypassed: true,
        },
      });

      const tokens = await this.issueTokenPair(user);
      return {
        userId: user.id,
        phoneE164,
        status: user.status,
        message:
          'Registration successful. Phone verification skipped for demo.',
        demoVerificationBypassed: true,
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        tokenType: tokens.tokenType,
        expiresIn: tokens.expiresIn,
        payeProfileId: paye.profileId,
      };
    }

    await this.issuePhoneVerification(user, 'registration');

    return {
      userId: user.id,
      phoneE164,
      status: user.status,
      message: 'Registration successful. Verify phone with the one-time code.',
      demoVerificationBypassed: false,
    };
  }

  async verifyPhone(dto: VerifyPhoneDto) {
    const phoneE164 = normalizePhoneToE164(dto.phone);
    const user = await this.users.findOne({ where: { phoneE164 } });
    if (!user) {
      throw new BadRequestException('Invalid verification request');
    }
    if (user.status === UserStatus.ACTIVE && user.phoneVerifiedAt) {
      throw new BadRequestException('Phone already verified');
    }

    const verification = await this.verifications.findOne({
      where: {
        userId: user.id,
        phoneE164,
        consumed: false,
        purpose: 'registration',
      },
      order: { createdAt: 'DESC' },
    });

    if (!verification) {
      throw new BadRequestException('No active verification code');
    }
    if (verification.expiresAt.getTime() < Date.now()) {
      throw new BadRequestException('Verification code expired');
    }
    if (verification.attemptCount >= verification.maxAttempts) {
      throw new ForbiddenException('Too many verification attempts');
    }

    verification.attemptCount += 1;
    await this.verifications.save(verification);

    const codeHash = sha256(dto.code.trim());
    if (codeHash !== verification.codeHash) {
      throw new UnauthorizedException('Invalid verification code');
    }

    verification.consumed = true;
    await this.verifications.save(verification);

    user.status = UserStatus.ACTIVE;
    user.phoneVerifiedAt = new Date();
    await this.users.save(user);

    const paye = await this.payeIssuer.issueProfileId(user.id);

    await this.audit.record({
      actorUserId: user.id,
      action: AuditAction.PHONE_VERIFIED,
      resourceType: 'user',
      resourceId: user.id,
    });
    await this.audit.record({
      actorUserId: user.id,
      action: AuditAction.PAYE_PROFILE_ISSUED,
      resourceType: 'paye_profile',
      resourceId: paye.profileId,
      metadata: {
        issuerMode: paye.issuerMode,
        note: 'System-issued profile ID; not an official tax identifier',
      },
    });

    return {
      userId: user.id,
      status: user.status,
      payeProfileId: paye.profileId,
      payeDisclaimer:
        'This identifier is system-issued for LRP Revenue Intelligence and is not an official tax identifier.',
    };
  }

  async resendCode(dto: ResendCodeDto) {
    const phoneE164 = normalizePhoneToE164(dto.phone);
    const user = await this.users.findOne({ where: { phoneE164 } });
    if (!user || user.status !== UserStatus.PENDING_PHONE_VERIFICATION) {
      // Avoid account enumeration
      return { message: 'If eligible, a new code has been sent.' };
    }

    const cooldown = this.config.get<number>('otp.resendCooldownSeconds') ?? 60;
    const maxSends = this.config.get<number>('otp.maxSendsPerHour') ?? 5;
    const latest = await this.verifications.findOne({
      where: { userId: user.id, purpose: 'registration' },
      order: { createdAt: 'DESC' },
    });

    if (
      latest?.lastSentAt &&
      Date.now() - latest.lastSentAt.getTime() < cooldown * 1000
    ) {
      throw new BadRequestException(
        `Please wait ${cooldown} seconds before requesting another code`,
      );
    }

    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const recentCount = await this.verifications.count({
      where: {
        userId: user.id,
        purpose: 'registration',
        createdAt: MoreThan(oneHourAgo),
      },
    });
    if (recentCount >= maxSends) {
      throw new ForbiddenException('OTP send rate limit exceeded');
    }

    await this.issuePhoneVerification(user, 'registration');
    return { message: 'If eligible, a new code has been sent.' };
  }

  async login(
    dto: LoginDto,
    meta?: { ip?: string; userAgent?: string },
  ) {
    const phoneE164 = normalizePhoneToE164(dto.phone);
    const user = await this.users.findOne({ where: { phoneE164 } });
    if (!user) {
      await this.audit.record({
        action: AuditAction.LOGIN_FAILURE,
        metadata: { reason: 'unknown_user' },
        ipAddress: meta?.ip,
        userAgent: meta?.userAgent,
      });
      throw new UnauthorizedException('Invalid credentials');
    }

    const ok = await bcrypt.compare(dto.password, user.passwordHash);
    if (!ok) {
      await this.audit.record({
        actorUserId: user.id,
        action: AuditAction.LOGIN_FAILURE,
        metadata: { reason: 'bad_password' },
        ipAddress: meta?.ip,
        userAgent: meta?.userAgent,
      });
      throw new UnauthorizedException('Invalid credentials');
    }

    if (user.status !== UserStatus.ACTIVE) {
      throw new ForbiddenException('Account is not active');
    }

    user.lastLoginAt = new Date();
    await this.users.save(user);

    const tokens = await this.issueTokenPair(user, meta);
    await this.audit.record({
      actorUserId: user.id,
      action: AuditAction.LOGIN_SUCCESS,
      resourceType: 'user',
      resourceId: user.id,
      ipAddress: meta?.ip,
      userAgent: meta?.userAgent,
    });

    return {
      ...tokens,
      user: {
        id: user.id,
        role: user.role,
        agencyId: user.agencyId,
        phoneE164: user.phoneE164,
      },
    };
  }

  async refresh(
    refreshToken: string,
    meta?: { ip?: string; userAgent?: string },
  ) {
    const tokenHash = sha256(refreshToken);
    const stored = await this.refreshTokens.findOne({ where: { tokenHash } });
    if (!stored || stored.revokedAt || stored.expiresAt.getTime() < Date.now()) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const user = await this.users.findOne({ where: { id: stored.userId } });
    if (!user || user.status !== UserStatus.ACTIVE) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    stored.revokedAt = new Date();
    await this.refreshTokens.save(stored);

    const tokens = await this.issueTokenPair(user, meta);
    const newHash = sha256(tokens.refreshToken);
    const newRow = await this.refreshTokens.findOne({
      where: { tokenHash: newHash },
    });
    if (newRow) {
      stored.replacedByTokenId = newRow.id;
      await this.refreshTokens.save(stored);
    }

    await this.audit.record({
      actorUserId: user.id,
      action: AuditAction.TOKEN_REFRESHED,
      resourceType: 'refresh_token',
      resourceId: stored.id,
      ipAddress: meta?.ip,
      userAgent: meta?.userAgent,
    });

    return tokens;
  }

  async logout(refreshToken: string, userId?: string) {
    const tokenHash = sha256(refreshToken);
    const stored = await this.refreshTokens.findOne({ where: { tokenHash } });
    if (stored && !stored.revokedAt) {
      stored.revokedAt = new Date();
      await this.refreshTokens.save(stored);
      await this.audit.record({
        actorUserId: userId ?? stored.userId,
        action: AuditAction.LOGOUT,
        resourceType: 'refresh_token',
        resourceId: stored.id,
      });
    }
    return { message: 'Logged out' };
  }

  private async issuePhoneVerification(user: User, purpose: string) {
    const length = this.config.get<number>('otp.length') ?? 6;
    const ttl = this.config.get<number>('otp.ttlSeconds') ?? 600;
    const maxAttempts = this.config.get<number>('otp.maxAttempts') ?? 5;
    const code = generateNumericOtp(length);

    const row = this.verifications.create({
      userId: user.id,
      phoneE164: user.phoneE164,
      codeHash: sha256(code),
      expiresAt: new Date(Date.now() + ttl * 1000),
      attemptCount: 0,
      maxAttempts,
      lastSentAt: new Date(),
      sendCount: 1,
      consumed: false,
      purpose,
    });
    await this.verifications.save(row);

    await this.sms.sendOtp(
      user.phoneE164,
      `Your LRP verification code expires in ${Math.floor(ttl / 60)} minutes.`,
    );

    // Development-only helper: never returned in production.
    if (this.config.get('nodeEnv') === 'development') {
      return { verificationId: row.id, debugCode: code };
    }
    return { verificationId: row.id };
  }

  private async issueTokenPair(
    user: User,
    meta?: { ip?: string; userAgent?: string },
  ) {
    const accessTtl = this.config.get<number>('jwt.accessTtlSeconds') ?? 900;
    const refreshTtl =
      this.config.get<number>('jwt.refreshTtlSeconds') ?? 604800;

    const accessToken = await this.jwt.signAsync(
      {
        sub: user.id,
        agencyId: user.agencyId,
        role: user.role,
        status: user.status,
        phoneE164: user.phoneE164,
      },
      {
        secret: this.config.get<string>('jwt.accessSecret'),
        expiresIn: accessTtl,
      },
    );

    const refreshToken = generateOpaqueToken();
    const row = this.refreshTokens.create({
      userId: user.id,
      tokenHash: sha256(refreshToken),
      expiresAt: new Date(Date.now() + refreshTtl * 1000),
      revokedAt: null,
      replacedByTokenId: null,
      userAgent: meta?.userAgent ?? null,
      ipAddress: meta?.ip ?? null,
    });
    await this.refreshTokens.save(row);

    return {
      accessToken,
      refreshToken,
      tokenType: 'Bearer',
      expiresIn: accessTtl,
    };
  }
}
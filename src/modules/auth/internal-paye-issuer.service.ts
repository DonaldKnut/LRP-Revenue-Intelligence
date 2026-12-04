import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { generatePayeProfileId } from '../../common/utils/crypto.util';
import { PayeProfile } from '../../database/entities';
import { PayeIssuerPort } from './paye-issuer.port';

@Injectable()
export class InternalPayeIssuerService implements PayeIssuerPort {
  constructor(
    private readonly config: ConfigService,
    @InjectRepository(PayeProfile)
    private readonly payeRepo: Repository<PayeProfile>,
  ) {}

  async issueProfileId(userId: string): Promise<{
    profileId: string;
    issuerMode: string;
    externalIssuerRef: string | null;
  }> {
    const prefix = this.config.get<string>('paye.idPrefix') ?? 'LRP-PAYE';
    const issuerMode = this.config.get<string>('paye.issuerMode') ?? 'internal';
    const maxAttempts = 8;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const profileId = generatePayeProfileId(prefix);
      try {
        const entity = this.payeRepo.create({
          userId,
          profileId,
          issuerMode,
          externalIssuerRef: null,
          immutable: true,
        });
        await this.payeRepo.save(entity);
        return { profileId, issuerMode, externalIssuerRef: null };
      } catch (err) {
        if (err instanceof QueryFailedError) {
          // Unique collision — retry with a new ID.
          continue;
        }
        throw err;
      }
    }

    throw new Error('Unable to allocate unique PAYE profile ID');
  }
}
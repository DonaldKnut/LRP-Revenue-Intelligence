import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PayeProfile, User, UserGeoPermission } from '../../database/entities';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(PayeProfile)
    private readonly payeProfiles: Repository<PayeProfile>,
    @InjectRepository(UserGeoPermission)
    private readonly geoPerms: Repository<UserGeoPermission>,
  ) {}

  async getMe(userId: string) {
    const user = await this.users.findOne({
      where: { id: userId },
      relations: ['agency'],
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const paye = await this.payeProfiles.findOne({ where: { userId } });
    const geoPermissions = await this.geoPerms.find({
      where: { userId },
      relations: ['geographicUnit'],
    });

    return {
      id: user.id,
      phoneE164: user.phoneE164,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      role: user.role,
      status: user.status,
      agency: {
        id: user.agencyId,
        code: user.agency?.code,
        name: user.agency?.name,
      },
      payeProfile: paye
        ? {
            profileId: paye.profileId,
            issuerMode: paye.issuerMode,
            issuedAt: paye.issuedAt,
            disclaimer:
              'System-issued profile ID; not an official tax identifier.',
          }
        : null,
      geographicPermissions: geoPermissions.map((p) => ({
        geographicUnitId: p.geographicUnitId,
        code: p.geographicUnit?.code,
        name: p.geographicUnit?.name,
        level: p.geographicUnit?.level,
        includeDescendants: p.includeDescendants,
      })),
      whatsappLinked: Boolean(user.whatsappPhoneE164),
      phoneVerifiedAt: user.phoneVerifiedAt,
      createdAt: user.createdAt,
    };
  }

  async findByWhatsAppPhone(phoneE164: string): Promise<User | null> {
    return this.users.findOne({ where: { whatsappPhoneE164: phoneE164 } });
  }

  async linkWhatsApp(userId: string, phoneE164: string) {
    const user = await this.users.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    user.whatsappPhoneE164 = phoneE164;
    user.whatsappLinkedAt = new Date();
    await this.users.save(user);
    return user;
  }
}
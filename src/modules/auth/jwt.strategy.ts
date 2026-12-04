import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { InjectRepository } from '@nestjs/typeorm';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { Repository } from 'typeorm';
import { UserStatus } from '../../common/enums';
import { RequestUser } from '../../common/guards/jwt-auth.guard';
import { User } from '../../database/entities';

interface JwtPayload {
  sub: string;
  agencyId: string;
  role: RequestUser['role'];
  status: UserStatus;
  phoneE164: string;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: ConfigService,
    @InjectRepository(User) private readonly users: Repository<User>,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.getOrThrow<string>('jwt.accessSecret'),
    });
  }

  async validate(payload: JwtPayload): Promise<RequestUser> {
    const user = await this.users.findOne({ where: { id: payload.sub } });
    if (!user || user.status === UserStatus.DEACTIVATED) {
      throw new UnauthorizedException('User not found or deactivated');
    }
    return {
      userId: user.id,
      agencyId: user.agencyId,
      role: user.role,
      status: user.status,
      phoneE164: user.phoneE164,
    };
  }
}
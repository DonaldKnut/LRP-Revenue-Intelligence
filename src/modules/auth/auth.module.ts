import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  Agency,
  PayeProfile,
  PhoneVerification,
  RefreshToken,
  User,
} from '../../database/entities';
import { NotificationsModule } from '../notifications/notifications.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { InternalPayeIssuerService } from './internal-paye-issuer.service';
import { JwtStrategy } from './jwt.strategy';
import { PAYE_ISSUER_PORT } from './paye-issuer.port';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      User,
      Agency,
      PhoneVerification,
      RefreshToken,
      PayeProfile,
    ]),
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.get<string>('jwt.accessSecret'),
      }),
    }),
    NotificationsModule,
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    JwtStrategy,
    InternalPayeIssuerService,
    { provide: PAYE_ISSUER_PORT, useExisting: InternalPayeIssuerService },
  ],
  exports: [AuthService, JwtModule],
})
export class AuthModule {}
import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../decorators/roles.decorator';
import { AuditAction, UserRole, UserStatus } from '../enums';
import { AuditService } from '../../modules/audit/audit.service';
import { RequestUser } from './jwt-auth.guard';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly auditService: AuditService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    const request = context.switchToHttp().getRequest<{
      user?: RequestUser;
      ip?: string;
      headers: Record<string, string | undefined>;
    }>();
    const user = request.user;

    if (!user) {
      return true; // public routes skip; JwtAuthGuard already enforced when needed
    }

    if (user.status !== UserStatus.ACTIVE) {
      throw new ForbiddenException('Account is not active');
    }

    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    if (!requiredRoles.includes(user.role)) {
      throw new ForbiddenException('Insufficient role');
    }

    if (user.role === UserRole.PLATFORM_ADMIN) {
      await this.auditService.record({
        actorUserId: user.userId,
        action: AuditAction.PLATFORM_ADMIN_ACCESS,
        resourceType: context.getClass().name,
        resourceId: context.getHandler().name,
        ipAddress: request.ip,
        userAgent: request.headers['user-agent'],
        metadata: { requiredRoles },
      });
    }

    return true;
  }
}
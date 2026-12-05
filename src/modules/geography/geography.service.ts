import { ForbiddenException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { UserRole } from '../../common/enums';
import { GeographicUnit, UserGeoPermission } from '../../database/entities';
import { RequestUser } from '../../common/guards/jwt-auth.guard';

@Injectable()
export class GeographyService {
  constructor(
    @InjectRepository(GeographicUnit)
    private readonly units: Repository<GeographicUnit>,
    @InjectRepository(UserGeoPermission)
    private readonly permissions: Repository<UserGeoPermission>,
    private readonly config: ConfigService,
  ) {}

  getMinAggregationCount(): number {
    return this.config.get<number>('geography.minAggregationCount') ?? 5;
  }

  async getAuthorizedUnitIds(user: RequestUser): Promise<string[] | 'all'> {
    if (user.role === UserRole.PLATFORM_ADMIN) {
      return 'all';
    }

    const perms = await this.permissions.find({
      where: { userId: user.userId },
    });
    if (perms.length === 0) {
      return [];
    }

    const authorized = new Set<string>();
    for (const perm of perms) {
      authorized.add(perm.geographicUnitId);
      if (perm.includeDescendants) {
        const descendants = await this.collectDescendants(
          perm.geographicUnitId,
        );
        descendants.forEach((id) => authorized.add(id));
      }
    }
    return [...authorized];
  }

  async assertAuthorized(
    user: RequestUser,
    geographicUnitIds: string[],
  ): Promise<void> {
    if (geographicUnitIds.length === 0) {
      return;
    }
    const allowed = await this.getAuthorizedUnitIds(user);
    if (allowed === 'all') {
      return;
    }
    const unauthorized = geographicUnitIds.filter((id) => !allowed.includes(id));
    if (unauthorized.length > 0) {
      throw new ForbiddenException(
        'Access denied for one or more geographic units',
      );
    }
  }

  async filterAuthorizedIds(
    user: RequestUser,
    requestedIds?: string[],
  ): Promise<string[] | undefined> {
    const allowed = await this.getAuthorizedUnitIds(user);
    if (allowed === 'all') {
      return requestedIds;
    }
    if (!requestedIds || requestedIds.length === 0) {
      return allowed;
    }
    const filtered = requestedIds.filter((id) => allowed.includes(id));
    if (filtered.length === 0) {
      throw new ForbiddenException('No authorized geography for this query');
    }
    return filtered;
  }

  async listUnitsForUser(user: RequestUser) {
    const allowed = await this.getAuthorizedUnitIds(user);
    if (allowed === 'all') {
      return this.units.find({ where: { isActive: true }, order: { name: 'ASC' } });
    }
    if (allowed.length === 0) {
      return [];
    }
    return this.units.find({
      where: { id: In(allowed), isActive: true },
      order: { name: 'ASC' },
    });
  }

  private async collectDescendants(parentId: string): Promise<string[]> {
    const children = await this.units.find({ where: { parentId } });
    const ids: string[] = [];
    for (const child of children) {
      ids.push(child.id);
      ids.push(...(await this.collectDescendants(child.id)));
    }
    return ids;
  }
}
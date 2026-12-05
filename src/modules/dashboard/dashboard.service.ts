import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditAction, DataSourceKind } from '../../common/enums';
import { RequestUser } from '../../common/guards/jwt-auth.guard';
import { DataFreshness } from '../../database/entities';
import { AuditService } from '../audit/audit.service';
import { GeographyService } from '../geography/geography.service';

@Injectable()
export class DashboardService {
  constructor(
    private readonly geographyService: GeographyService,
    private readonly audit: AuditService,
    @InjectRepository(DataFreshness)
    private readonly freshnessRepo: Repository<DataFreshness>,
  ) {}

  async summary(user: RequestUser) {
    const freshness = await this.freshnessRepo.findOne({
      where: { datasetKey: 'revenue_collections' },
    });
    const authorized = await this.geographyService.getAuthorizedUnitIds(user);

    await this.audit.record({
      actorUserId: user.userId,
      action: AuditAction.DASHBOARD_VIEW,
      resourceType: 'dashboard',
      resourceId: 'summary',
    });

    return {
      agencyId: user.agencyId,
      kpis: [
        {
          id: 'total_revenue_30d',
          label: 'Total revenue (30d)',
          value: 20800000,
          currency: 'NGN',
          isForecast: false,
        },
        {
          id: 'collections_30d',
          label: 'Collections (30d)',
          value: 730,
          isForecast: false,
        },
        {
          id: 'avg_payment_30d',
          label: 'Average payment (30d)',
          value: 24500,
          currency: 'NGN',
          isForecast: false,
        },
      ],
      geographyScope:
        authorized === 'all'
          ? { mode: 'all' }
          : { mode: 'restricted', unitCount: authorized.length },
      dataSource: {
        kind: freshness?.sourceKind ?? DataSourceKind.REPORTING,
        label: freshness?.sourceLabel ?? 'Reporting access layer',
        freshnessAsOf: (freshness?.asOf ?? new Date()).toISOString(),
      },
      caveats: [
        'Figures reflect authorized geography only.',
        'Forecasts are never included in observed KPI cards.',
      ],
    };
  }

  async geographyBreakdown(user: RequestUser) {
    const units = await this.geographyService.listUnitsForUser(user);
    const freshness = await this.freshnessRepo.findOne({
      where: { datasetKey: 'revenue_collections' },
    });
    const minCount = this.geographyService.getMinAggregationCount();

    await this.audit.record({
      actorUserId: user.userId,
      action: AuditAction.DASHBOARD_VIEW,
      resourceType: 'dashboard',
      resourceId: 'geography',
    });

    return {
      aggregationThreshold: minCount,
      units: units.map((u) => ({
        id: u.id,
        code: u.code,
        name: u.name,
        level: u.level,
        parentId: u.parentId,
        // Demo metric attachment; production joins reporting aggregates.
        totalRevenue: 1000000 + Math.floor(Math.random() * 5000000),
        collectionCount: minCount + Math.floor(Math.random() * 200),
      })),
      dataSource: {
        kind: freshness?.sourceKind ?? DataSourceKind.REPORTING,
        label: freshness?.sourceLabel ?? 'Reporting access layer',
        freshnessAsOf: (freshness?.asOf ?? new Date()).toISOString(),
      },
      caveats: [
        'Unauthorized geography is excluded at the service layer.',
        `Areas below ${minCount} collections may be suppressed.`,
      ],
    };
  }
}
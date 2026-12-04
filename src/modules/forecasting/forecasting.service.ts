import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditAction } from '../../common/enums';
import { RequestUser } from '../../common/guards/jwt-auth.guard';
import { AnalyticsRun } from '../../database/entities';
import { AuditService } from '../audit/audit.service';
import { GeographyService } from '../geography/geography.service';

@Injectable()
export class ForecastingService {
  constructor(
    @InjectRepository(AnalyticsRun)
    private readonly runs: Repository<AnalyticsRun>,
    private readonly audit: AuditService,
    private readonly geography: GeographyService,
  ) {}

  async listForecasts(user: RequestUser, metricId?: string) {
    await this.geography.getAuthorizedUnitIds(user);

    const runs = await this.runs.find({
      where: { kind: 'forecast', status: 'completed' },
      order: { createdAt: 'DESC' },
      take: 20,
    });

    await this.audit.record({
      actorUserId: user.userId,
      action: AuditAction.FORECAST_VIEW,
      resourceType: 'forecast',
      metadata: { metricId },
    });

    const items = runs
      .map((run) => {
        const summary = run.resultSummaryJson
          ? (JSON.parse(run.resultSummaryJson) as Record<string, unknown>)
          : {};
        if (metricId && summary.metricId !== metricId) {
          return null;
        }
        return {
          runId: run.id,
          metricId: summary.metricId ?? 'total_revenue',
          method: run.modelName,
          modelVersion: run.modelVersion,
          period: {
            start: run.periodStart,
            end: run.periodEnd,
          },
          projectedValue: summary.projectedValue ?? null,
          confidenceInterval: summary.confidenceInterval ?? null,
          isForecast: true,
          caveats: [
            'This is a model projection, not an observed fact.',
            ...(Array.isArray(summary.caveats)
              ? (summary.caveats as string[])
              : []),
          ],
          generatedAt: run.completedAt ?? run.createdAt,
        };
      })
      .filter(Boolean);

    if (items.length === 0) {
      return {
        items: [
          {
            runId: 'demo-forecast-1',
            metricId: metricId ?? 'total_revenue',
            method: 'seasonal_naive',
            modelVersion: '0.1.0',
            period: {
              start: new Date().toISOString().slice(0, 10),
              end: new Date(Date.now() + 30 * 86400000)
                .toISOString()
                .slice(0, 10),
            },
            projectedValue: 22000000,
            confidenceInterval: { low: 18000000, high: 26000000 },
            isForecast: true,
            caveats: [
              'This is a model projection, not an observed fact.',
              'Confidence intervals assume stable collection patterns.',
            ],
            generatedAt: new Date().toISOString(),
          },
        ],
      };
    }

    return { items };
  }

  async listAnomalies(user: RequestUser, metricId?: string) {
    await this.geography.getAuthorizedUnitIds(user);

    const runs = await this.runs.find({
      where: { kind: 'anomaly', status: 'completed' },
      order: { createdAt: 'DESC' },
      take: 20,
    });

    await this.audit.record({
      actorUserId: user.userId,
      action: AuditAction.ANOMALY_VIEW,
      resourceType: 'anomaly',
      metadata: { metricId },
    });

    const items = runs
      .map((run) => {
        const summary = run.resultSummaryJson
          ? (JSON.parse(run.resultSummaryJson) as Record<string, unknown>)
          : {};
        if (metricId && summary.metricId !== metricId) {
          return null;
        }
        return {
          runId: run.id,
          metricId: summary.metricId ?? 'total_revenue',
          method: run.modelName,
          modelVersion: run.modelVersion,
          severity: summary.severity ?? 'medium',
          period: {
            start: run.periodStart,
            end: run.periodEnd,
          },
          observedValue: summary.observedValue ?? null,
          expectedRange: summary.expectedRange ?? null,
          isForecast: false,
          caveats: [
            'Anomaly scores are statistical signals, not confirmed incidents.',
            ...(Array.isArray(summary.caveats)
              ? (summary.caveats as string[])
              : []),
          ],
          generatedAt: run.completedAt ?? run.createdAt,
        };
      })
      .filter(Boolean);

    if (items.length === 0) {
      return {
        items: [
          {
            runId: 'demo-anomaly-1',
            metricId: metricId ?? 'total_revenue',
            method: 'zscore_rolling_28d',
            modelVersion: '0.1.0',
            severity: 'medium',
            period: {
              start: new Date(Date.now() - 7 * 86400000)
                .toISOString()
                .slice(0, 10),
              end: new Date().toISOString().slice(0, 10),
            },
            observedValue: 900000,
            expectedRange: { low: 1200000, high: 2500000 },
            isForecast: false,
            caveats: [
              'Anomaly scores are statistical signals, not confirmed incidents.',
            ],
            generatedAt: new Date().toISOString(),
          },
        ],
      };
    }

    return { items };
  }
}
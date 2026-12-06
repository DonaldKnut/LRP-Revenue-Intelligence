import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import type { RequestUser } from '../../common/guards/jwt-auth.guard';
import { AnalyticsService } from './analytics.service';
import { AnalyticsQueryDto } from './dto/analytics-query.dto';
import { ForecastingService } from '../forecasting/forecasting.service';

@ApiTags('analytics')
@ApiBearerAuth()
@Controller('analytics')
export class AnalyticsController {
  constructor(
    private readonly analyticsService: AnalyticsService,
    private readonly forecastingService: ForecastingService,
  ) {}

  @Public()
  @Throttle({ default: { limit: 8, ttl: 60000 } })
  @Post('guest-query')
  @ApiOperation({
    summary:
      'Public guest analytics against the demo agency (throttled, allowlisted metrics only)',
  })
  guestQuery(@Body() dto: AnalyticsQueryDto) {
    return this.analyticsService.guestQuery(dto);
  }

  @Post('query')
  @ApiOperation({
    summary: 'Natural-language analytics against approved metrics only',
  })
  query(@CurrentUser() user: RequestUser, @Body() dto: AnalyticsQueryDto) {
    return this.analyticsService.query(user, dto);
  }

  @Get('forecasts')
  @ApiOperation({
    summary: 'List forecast results (projections, not observed facts)',
  })
  forecasts(
    @CurrentUser() user: RequestUser,
    @Query('metricId') metricId?: string,
  ) {
    return this.forecastingService.listForecasts(user, metricId);
  }

  @Get('anomalies')
  @ApiOperation({ summary: 'List detected anomalies with severity and method' })
  anomalies(
    @CurrentUser() user: RequestUser,
    @Query('metricId') metricId?: string,
  ) {
    return this.forecastingService.listAnomalies(user, metricId);
  }
}
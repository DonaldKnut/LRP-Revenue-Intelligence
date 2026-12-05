import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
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
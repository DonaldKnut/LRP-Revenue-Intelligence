import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import type { RequestUser } from '../../common/guards/jwt-auth.guard';
import { ChatService } from './chat/chat.service';
import { AnalyticsQueryDto } from './dto/analytics-query.dto';
import { GuestAnalyticsQueryDto } from './dto/guest-analytics-query.dto';
import { ForecastingService } from '../forecasting/forecasting.service';

@ApiTags('analytics')
@ApiBearerAuth()
@Controller('analytics')
export class AnalyticsController {
  constructor(
    private readonly chatService: ChatService,
    private readonly forecastingService: ForecastingService,
  ) {}

  @Post('query')
  @ApiOperation({
    summary:
      'Authenticated tax + revenue assistant over approved metrics (enriched answer shape)',
  })
  query(@CurrentUser() user: RequestUser, @Body() dto: AnalyticsQueryDto) {
    return this.chatService.askUser(user, dto);
  }

  @Public()
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @Post('guest-query')
  @ApiOperation({
    summary:
      'Public demo assistant (tax guidance + demo revenue), throttled and demo-scoped',
  })
  guestQuery(@Body() dto: GuestAnalyticsQueryDto) {
    return this.chatService.askGuest(dto);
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
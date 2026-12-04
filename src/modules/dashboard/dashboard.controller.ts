import { Controller, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { RequestUser } from '../../common/guards/jwt-auth.guard';
import { DashboardService } from './dashboard.service';

@ApiTags('dashboard')
@ApiBearerAuth()
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('summary')
  @ApiOperation({ summary: 'Revenue dashboard summary for authorized scope' })
  summary(@CurrentUser() user: RequestUser) {
    return this.dashboardService.summary(user);
  }

  @Get('geography')
  @ApiOperation({
    summary: 'Geographic revenue breakdown for authorized units',
  })
  geography(@CurrentUser() user: RequestUser) {
    return this.dashboardService.geographyBreakdown(user);
  }
}
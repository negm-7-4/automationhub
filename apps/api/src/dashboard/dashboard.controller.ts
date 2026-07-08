import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CurrentOrg } from '../common/decorators/current-org.decorator';
import { OrgGuard } from '../common/guards/org.guard';
import type { OrgContext } from '../common/types/request-context';
import { DashboardService } from './dashboard.service';

@ApiTags('dashboard')
@Controller('dashboard')
@UseGuards(OrgGuard)
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  @Get('stats')
  stats(@CurrentOrg() org: OrgContext) {
    return this.dashboard.stats(org.organizationId);
  }

  @Get('trend')
  trend(@CurrentOrg() org: OrgContext, @Query('days') days?: string) {
    const parsed = Number(days);
    return this.dashboard.trend(
      org.organizationId,
      Number.isFinite(parsed) && parsed > 0 ? Math.min(parsed, 90) : 14,
    );
  }

  @Get('activity')
  activity(@CurrentOrg() org: OrgContext, @Query('limit') limit?: string) {
    const parsed = Number(limit);
    return this.dashboard.activity(
      org.organizationId,
      Number.isFinite(parsed) && parsed > 0 ? Math.min(parsed, 100) : 12,
    );
  }
}

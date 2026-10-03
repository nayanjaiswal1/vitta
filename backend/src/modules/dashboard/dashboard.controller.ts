import { Controller, Get, Query, UseGuards, Request } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { DashboardService } from './dashboard.service';

@ApiTags('Dashboard')
@ApiBearerAuth()
@Controller('dashboard')
@UseGuards(JwtAuthGuard)
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  /**
   * GET /dashboard/category-stats
   * Get category spending statistics
   */
  @Get('category-stats')
  async getCategoryStats(
    @Request() req: Record<string, unknown>,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    const user = req.user as { id?: string; userId?: string } | undefined;
    const userId = user?.id || user?.userId;

    const now = new Date();
    const start = startDate ? new Date(startDate) : new Date(now.getFullYear(), now.getMonth(), 1);
    const end = endDate ? new Date(endDate) : new Date(now.getFullYear(), now.getMonth() + 1, 0);

    return this.dashboardService.getCategoryStats(userId, start, end);
  }

  /**
   * GET /dashboard/bills
   * Get upcoming bills
   */
  @Get('bills')
  async getBills(@Request() req: any) {
    const userId = req.user?.id || req.user?.userId;
    return this.dashboardService.getBills(userId);
  }

  /**
   * GET /dashboard/goals
   * Get financial goals
   */
  @Get('goals')
  async getGoals(@Request() req: any) {
    const userId = req.user?.id || req.user?.userId;
    return this.dashboardService.getGoals(userId);
  }

  /**
   * GET /dashboard/cash-flow
   * Get cash flow data
   */
  @Get('cash-flow')
  async getCashFlow(
    @Request() req: Record<string, unknown>,
    @Query('period') period?: 'week' | 'month' | 'year',
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    const user = req.user as { id?: string; userId?: string } | undefined;
    const userId = user?.id || user?.userId;
    return this.dashboardService.getCashFlow(userId, period || 'month', startDate, endDate);
  }

  /**
   * GET /dashboard/summary
   * Get complete dashboard summary
   */
  @Get('summary')
  async getDashboardSummary(@Request() req: any) {
    const userId = req.user?.id || req.user?.userId;
    return this.dashboardService.getDashboardSummary(userId);
  }
}

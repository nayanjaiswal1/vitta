import {
  Controller,
  Get,
  Put,
  Post,
  Body,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { BalanceSnapshotsService } from './balance-snapshots.service';
import {
  UpsertBalanceSnapshotDto,
  BulkUpsertSnapshotDto,
  CalculateSnapshotsDto,
} from './dto/balance-snapshot.dto';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { CurrentUser } from '@common/decorators/current-user.decorator';

@ApiTags('Balance Snapshots')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('balance-snapshots')
export class BalanceSnapshotsController {
  constructor(private readonly service: BalanceSnapshotsService) {}

  @Get('monthly')
  @ApiOperation({ summary: 'Get monthly balance matrix for all accounts' })
  @ApiResponse({ status: 200, description: 'Monthly matrix retrieved' })
  getMonthlyMatrix(
    @CurrentUser('id') userId: string,
    @Query('year') year: number,
    @Query('month') month: number,
  ) {
    return this.service.getMonthlyMatrix(userId, +year, +month);
  }

  @Put()
  @ApiOperation({ summary: 'Upsert a single balance snapshot' })
  @ApiResponse({ status: 200, description: 'Snapshot upserted with diff info' })
  upsertSnapshot(
    @CurrentUser('id') userId: string,
    @Body() dto: UpsertBalanceSnapshotDto,
  ) {
    return this.service.upsertSnapshot(userId, dto);
  }

  @Post('bulk-upsert')
  @ApiOperation({ summary: 'Bulk upsert multiple balance snapshots' })
  @ApiResponse({ status: 201, description: 'Snapshots upserted' })
  bulkUpsert(
    @CurrentUser('id') userId: string,
    @Body() dto: BulkUpsertSnapshotDto,
  ) {
    return this.service.bulkUpsert(userId, dto);
  }

  @Post('calculate')
  @ApiOperation({ summary: 'Auto-calculate snapshots from transaction history' })
  @ApiResponse({ status: 201, description: 'Snapshots calculated from transactions' })
  calculateFromTransactions(
    @CurrentUser('id') userId: string,
    @Body() dto: CalculateSnapshotsDto,
  ) {
    return this.service.calculateFromTransactions(userId, dto.year, dto.month);
  }
}

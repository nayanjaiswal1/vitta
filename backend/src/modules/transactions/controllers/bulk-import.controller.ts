import { Controller, Get, Post, Body, Param, UseGuards, BadRequestException } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { TransactionsService } from '../transactions.service';
import { AiBulkApplyService } from '../ai-bulk-apply.service';
import { TransactionImportService } from '../transaction-import.service';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { BulkImportTransactionsDto } from '../dto/bulk-import-transactions.dto';
import { Ownership } from '@common/decorators/ownership.decorator';
import { Transaction } from '@database/entities';
import { MergeTransactionsDto, MarkNotDuplicateDto } from '../dto/merge-transactions.dto';
import { BulkApplyTransactionsDto, SettleTradesDto } from '../dto/transaction.dto';

@ApiTags('Bulk Operations')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('transactions')
export class BulkImportController {
  constructor(
    private readonly transactionsService: TransactionsService,
    private readonly transactionImportService: TransactionImportService,
    private readonly aiBulkApplyService: AiBulkApplyService,
  ) {}

  @Post('bulk-delete')
  @ApiOperation({ summary: 'Bulk delete transactions' })
  bulkDelete(@CurrentUser('id') userId: string, @Body('ids') ids: string[]) {
    if (!Array.isArray(ids) || ids.length === 0) {
      throw new BadRequestException('ids must be a non-empty array');
    }
    return this.transactionsService.bulkRemove(userId, ids);
  }

  @Post('bulk-apply')
  @ApiOperation({ summary: 'Bulk update and/or delete transactions in one call' })
  bulkApply(@CurrentUser('id') userId: string, @Body() dto: BulkApplyTransactionsDto) {
    if (!dto.updates?.length && !dto.deleteIds?.length && !dto.splits?.length) {
      throw new BadRequestException('Provide updates, deleteIds and/or splits');
    }
    return this.aiBulkApplyService.apply(userId, dto);
  }

  @Post('settle-trades')
  @ApiOperation({
    summary: 'Turn trading rows into transfers with a trading account; optionally book the net P/L',
  })
  settleTrades(@CurrentUser('id') userId: string, @Body() dto: SettleTradesDto) {
    return this.transactionsService.settleTrades(userId, dto);
  }

  @Post('bulk-import')
  @ApiOperation({ summary: 'Bulk import transactions from parsed statement' })
  async bulkImport(@CurrentUser('id') userId: string, @Body() dto: BulkImportTransactionsDto) {
    return this.transactionImportService.bulkImport({
      userId,
      accountId: dto.accountId,
      importLogId: dto.importLogId,
      transactions: dto.transactions,
      createStatementTag: dto.createStatementTag,
      statementTagName: dto.statementTagName,
    });
  }

  @Post(':id/merge')
  @Ownership(Transaction)
  @ApiOperation({ summary: 'Merge duplicate transactions into a primary transaction' })
  mergeTransactions(
    @Param('id') primaryId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: MergeTransactionsDto,
  ) {
    return this.transactionsService.mergeTransactions(userId, primaryId, dto.duplicateIds);
  }

  @Post(':id/unmerge')
  @Ownership(Transaction)
  @ApiOperation({ summary: 'Unmerge a previously merged transaction' })
  unmergeTransaction(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.transactionsService.unmergeTransaction(userId, id);
  }

  @Post(':id/mark-not-duplicate')
  @Ownership(Transaction)
  @ApiOperation({ summary: 'Mark two transactions as not duplicates' })
  markAsNotDuplicate(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @Body() dto: MarkNotDuplicateDto,
  ) {
    return this.transactionsService.markAsNotDuplicate(userId, id, dto.comparedWithId);
  }

  @Get(':id/merged')
  @Ownership(Transaction)
  @ApiOperation({ summary: 'Get transactions that were merged into this transaction' })
  getMergedTransactions(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.transactionsService.getMergedTransactions(userId, id);
  }
}

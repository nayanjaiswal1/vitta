import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UseGuards,
  BadRequestException,
  UseInterceptors,
  UploadedFiles,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { TransactionsService } from './transactions.service';
import { TransactionPatternService } from './transaction-pattern.service';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { Ownership } from '@common/decorators/ownership.decorator';
import { Transaction, TransactionPattern } from '@database/entities';
import { MergeTransactionsDto, MarkNotDuplicateDto } from './dto/merge-transactions.dto';
import {
  CreateTransactionDto,
  UpdateTransactionDto,
  GetStatsDto,
  TransactionFilters,
} from './dto/transaction.dto';
import { RecordTransactionSettlementDto } from './dto/record-transaction-settlement.dto';
import { ValidateAccountMatchDto } from './dto/validate-account-match.dto';
import { BulkImportTransactionsDto } from './dto/bulk-import-transactions.dto';
import { TransactionImportService } from './transaction-import.service';

@ApiTags('Transactions')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('transactions')
export class TransactionsController {
  constructor(
    private readonly transactionsService: TransactionsService,
    private readonly transactionImportService: TransactionImportService,
    private readonly patternService: TransactionPatternService,
  ) {}

  @Post()
  create(@CurrentUser('id') userId: string, @Body() createDto: CreateTransactionDto) {
    return this.transactionsService.create(userId, createDto);
  }

  @Get()
  findAll(@CurrentUser('id') userId: string, @Query() filters: TransactionFilters) {
    return this.transactionsService.findAll(userId, filters);
  }

  @Get('stats')
  getStats(@CurrentUser('id') userId: string, @Query() query: GetStatsDto) {
    const startDate = new Date(query.startDate);
    const endDate = new Date(query.endDate);

    // Validate dates
    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
      throw new BadRequestException('Invalid date format. Please use ISO date strings.');
    }

    if (endDate < startDate) {
      throw new BadRequestException('End date must be after start date');
    }

    return this.transactionsService.getStats(userId, startDate, endDate);
  }

  @Get(':id')
  @Ownership(Transaction)
  findOne(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.transactionsService.findOne(id, userId);
  }

  @Get(':id/source')
  @Ownership(Transaction)
  @ApiOperation({ summary: 'Get transaction source for navigation' })
  getTransactionSource(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.transactionsService.getTransactionSource(id, userId);
  }

  @Patch(':id')
  @Ownership(Transaction)
  update(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @Body() updateDto: UpdateTransactionDto,
  ) {
    return this.transactionsService.update(id, userId, updateDto);
  }

  @Post(':id/attachments')
  @Ownership(Transaction)
  @UseInterceptors(FilesInterceptor('files', 5))
  @ApiOperation({ summary: 'Upload attachments for a transaction' })
  addAttachments(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @UploadedFiles() files: Express.Multer.File[],
  ) {
    if (!files?.length) {
      throw new BadRequestException('No attachment files were uploaded');
    }

    return this.transactionsService.addAttachments(id, userId, files);
  }

  @Post(':id/settlements')
  @Ownership(Transaction)
  @ApiOperation({ summary: 'Record a settlement against a collaborative transaction' })
  recordSettlement(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @Body() settlementDto: RecordTransactionSettlementDto,
  ) {
    return this.transactionsService.recordSettlement(id, userId, settlementDto);
  }

  @Delete(':id')
  @Ownership(Transaction)
  remove(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.transactionsService.remove(id, userId);
  }

  @Post('bulk-delete')
  @ApiOperation({ summary: 'Bulk delete transactions' })
  bulkDelete(@CurrentUser('id') userId: string, @Body('ids') ids: string[]) {
    if (!Array.isArray(ids) || ids.length === 0) {
      throw new BadRequestException('ids must be a non-empty array');
    }
    return this.transactionsService.bulkRemove(userId, ids);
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

  @Post('validate-account-match')
  @ApiOperation({ summary: 'Validate if parsed statement matches target account' })
  async validateAccountMatch(
    @CurrentUser('id') userId: string,
    @Body() dto: ValidateAccountMatchDto,
  ) {
    return this.transactionImportService.validateAccountMatch(
      dto.accountId,
      dto.parsedAccountNumber,
      dto.parsedBankName,
      userId,
    );
  }

  @Post('bulk-import')
  @ApiOperation({ summary: 'Bulk import transactions from parsed statement' })
  async bulkImport(@CurrentUser('id') userId: string, @Body() dto: BulkImportTransactionsDto) {
    return this.transactionImportService.bulkImport({
      userId,
      accountId: dto.accountId,
      statementId: dto.statementId,
      transactions: dto.transactions,
      createStatementTag: dto.createStatementTag,
      statementTagName: dto.statementTagName,
    });
  }

  @Post(':id/convert-to-group-expense')
  @Ownership(Transaction)
  @ApiOperation({ summary: 'Convert transaction to group expense' })
  convertToGroupExpense(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.transactionsService.convertToGroupExpense(id, userId);
  }

  @Post(':id/convert-to-lend-borrow')
  @Ownership(Transaction)
  @ApiOperation({ summary: 'Convert transaction to lend/borrow' })
  convertToLendBorrow(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.transactionsService.convertToLendBorrow(id, userId);
  }

  // Transaction Pattern/Suggestion endpoints
  @Get('suggestions/search')
  @ApiOperation({ summary: 'Get transaction suggestions based on description' })
  async getSuggestions(
    @CurrentUser('id') userId: string,
    @Query('q') description: string,
    @Query('limit') limit?: number,
  ) {
    if (!description) {
      return [];
    }
    return this.patternService.getSuggestions(userId, description, limit ? +limit : 5);
  }

  @Get('patterns')
  @ApiOperation({ summary: 'Get all transaction patterns for the user' })
  async getPatterns(@CurrentUser('id') userId: string, @Query('activeOnly') activeOnly?: string) {
    return this.patternService.getUserPatterns(userId, activeOnly !== 'false');
  }

  @Post('patterns/:patternId/use')
  @Ownership(TransactionPattern, 'patternId')
  @ApiOperation({ summary: 'Mark a pattern as used (when user accepts suggestion)' })
  async markPatternUsed(@Param('patternId') patternId: string, @CurrentUser('id') userId: string) {
    await this.patternService.markPatternUsed(patternId, userId);
    return { success: true };
  }

  @Post('patterns/:patternId/disable')
  @Ownership(TransactionPattern, 'patternId')
  @ApiOperation({ summary: 'Disable a pattern' })
  async disablePattern(@Param('patternId') patternId: string, @CurrentUser('id') userId: string) {
    await this.patternService.disablePattern(patternId, userId);
    return { success: true };
  }

  @Delete('patterns/:patternId')
  @Ownership(TransactionPattern, 'patternId')
  @ApiOperation({ summary: 'Delete a pattern' })
  async deletePattern(@Param('patternId') patternId: string, @CurrentUser('id') userId: string) {
    await this.patternService.deletePattern(patternId, userId);
    return { success: true };
  }
}

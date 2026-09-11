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
  Inject,
  forwardRef,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { TransactionsService } from './transactions.service';
import { AiService } from '../ai/ai.service';
import { GroupsService } from '../groups/groups.service';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { Ownership } from '@common/decorators/ownership.decorator';
import { Transaction } from '@database/entities';
import {
  CreateTransactionDto,
  UpdateTransactionDto,
  GetStatsDto,
  TransactionFilters,
} from './dto/transaction.dto';
import { RecordTransactionSettlementDto } from './dto/record-transaction-settlement.dto';
import { SplitTransactionDto } from '../groups/dto/split-transaction.dto';

@ApiTags('Transactions')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('transactions')
export class TransactionsController {
  constructor(
    private readonly transactionsService: TransactionsService,
    private readonly aiService: AiService,
    @Inject(forwardRef(() => GroupsService))
    private readonly groupsService: GroupsService,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Create a new transaction' })
  create(@CurrentUser('id') userId: string, @Body() createDto: CreateTransactionDto) {
    return this.transactionsService.create(userId, createDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all transactions with optional filters' })
  findAll(@CurrentUser('id') userId: string, @Query() filters: TransactionFilters) {
    return this.transactionsService.findAll(userId, filters);
  }

  @Get('stats')
  @ApiOperation({ summary: 'Get transaction statistics for a date range' })
  getStats(@CurrentUser('id') userId: string, @Query() query: GetStatsDto) {
    const startDate = new Date(query.startDate);
    const endDate = new Date(query.endDate);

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
  @ApiOperation({ summary: 'Get a single transaction by ID' })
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
  @ApiOperation({ summary: 'Update a transaction' })
  update(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @Body() updateDto: UpdateTransactionDto,
  ) {
    return this.transactionsService.update(id, userId, updateDto);
  }

  @Delete(':id')
  @Ownership(Transaction)
  @ApiOperation({ summary: 'Delete a transaction (soft delete)' })
  remove(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.transactionsService.remove(id, userId);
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

  @Post(':id/ai-name')
  @Ownership(Transaction)
  @ApiOperation({ summary: 'Generate an AI display name + icon for a transaction' })
  generateAiName(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.aiService.generateTransactionDisplayName(userId, id);
  }

  @Post(':id/split')
  @Ownership(Transaction)
  @ApiOperation({
    summary:
      'Split a transaction (whole-amount or itemized) with a group or one-to-one participant',
  })
  splitTransaction(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @Body() dto: SplitTransactionDto,
  ) {
    return this.groupsService.splitTransaction(userId, id, dto);
  }

  @Delete(':id/split')
  @Ownership(Transaction)
  @ApiOperation({ summary: 'Undo a transaction split' })
  deleteSplit(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.groupsService.deleteSplit(userId, id);
  }
}

import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Query,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { AccountsService } from './accounts.service';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { CreateAccountDto, UpdateAccountDto } from './dto/account.dto';

@ApiTags('Accounts')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('accounts')
export class AccountsController {
  constructor(private readonly accountsService: AccountsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new account' })
  create(@CurrentUser('id') userId: string, @Body() createDto: CreateAccountDto) {
    return this.accountsService.create(userId, createDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all accounts for current user with filters and pagination' })
  @ApiQuery({ name: 'searchTerm', required: false, type: String })
  @ApiQuery({ name: 'accountType', required: false, type: String })
  @ApiQuery({ name: 'reconciliationStatus', required: false, type: String })
  @ApiQuery({ name: 'minBalance', required: false, type: Number })
  @ApiQuery({ name: 'maxBalance', required: false, type: Number })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'sortBy', required: false, type: String })
  @ApiQuery({ name: 'sortOrder', required: false, enum: ['asc', 'desc'] })
  @ApiQuery({
    name: 'includeArchived',
    required: false,
    type: Boolean,
    description: 'Include archived (soft-deleted) accounts. Default: false.',
  })
  findAll(
    @CurrentUser('id') userId: string,
    @Query('searchTerm') searchTerm?: string,
    @Query('accountType') accountType?: string,
    @Query('reconciliationStatus') reconciliationStatus?: string,
    @Query('minBalance') minBalance?: string,
    @Query('maxBalance') maxBalance?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('sortBy') sortBy?: string,
    @Query('sortOrder') sortOrder?: string,
    @Query('includeArchived') includeArchived?: string,
  ) {
    return this.accountsService.findAll(userId, {
      searchTerm: searchTerm?.trim() || undefined,
      accountType: accountType?.trim() || undefined,
      reconciliationStatus: reconciliationStatus?.trim() || undefined,
      minBalance: minBalance ? Number(minBalance) : undefined,
      maxBalance: maxBalance ? Number(maxBalance) : undefined,
      page: page ? Math.max(1, Number(page)) : 1,
      limit: limit ? Math.min(100, Math.max(1, Number(limit))) : 50,
      sortBy: sortBy?.trim() || 'createdAt',
      sortOrder: sortOrder === 'asc' ? 'ASC' : 'DESC',
      includeArchived: includeArchived === 'true',
    });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a specific account (including archived ones)' })
  findOne(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.accountsService.findOne(id, userId, { includeInactive: true });
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update an account' })
  update(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @Body() updateDto: UpdateAccountDto,
  ) {
    return this.accountsService.update(id, userId, updateDto);
  }

  @Delete(':id')
  @ApiOperation({
    summary: 'Archive an account (soft delete) — its transactions are kept, use restore to undo',
  })
  archive(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.accountsService.archive(id, userId);
  }

  @Patch(':id/restore')
  @ApiOperation({ summary: 'Restore a previously archived account' })
  restore(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.accountsService.restore(id, userId);
  }

  @Delete(':id/permanent')
  @ApiOperation({
    summary: 'Permanently delete an account — only allowed when it has zero transactions',
  })
  hardDelete(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.accountsService.hardDelete(id, userId);
  }
}

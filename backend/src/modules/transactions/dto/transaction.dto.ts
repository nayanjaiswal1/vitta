import {
  IsString,
  IsNumber,
  IsInt,
  IsEnum,
  IsDate,
  IsOptional,
  Max,
  MaxDate,
  Min,
  NotEquals,
  MaxLength,
  IsUUID,
  IsObject,
  ValidateIf,
  ValidateNested,
  IsArray,
  ArrayMaxSize,
  ArrayMinSize,
  IsBoolean,
  IsDateString,
  IsIn,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { TransactionSource, TransactionType } from '@database/entities';
import { ITEM_ICON_VOCABULARY } from '../../ai/dto/ai.dto';
import { REPEAT_KINDS, type RepeatKind } from '../line-items';

export { TransactionType };

// One day of slack: "today" for a user east of the server can already be tomorrow in UTC.
const latestTransactionDate = () => new Date(Date.now() + 24 * 60 * 60 * 1000);
const FUTURE_DATE = { message: 'Date cannot be in the future' };

export enum TransactionStatus {
  DRAFT = 'draft',
  PENDING_REVIEW = 'pending_review',
  CONFIRMED = 'confirmed',
  SETTLED = 'settled',
  CANCELLED = 'cancelled',
}

export enum TransactionScope {
  PERSONAL = 'personal',
  SHARED = 'shared',
  GROUP = 'group',
  FAMILY = 'family',
  LEND = 'lend',
  BORROW = 'borrow',
}

/** What the AI (or the user) says about a purchased item; see line-items.ts. */
export class LineItemDetailsDto {
  @ApiPropertyOptional({ description: 'Stable product name, same every time it is bought' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  product?: string;

  @ApiPropertyOptional({ description: 'Pack size or measure, e.g. "1 L", "500 g"' })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  unit?: string;

  @ApiPropertyOptional({ enum: ITEM_ICON_VOCABULARY })
  @IsOptional()
  @IsIn(ITEM_ICON_VOCABULARY)
  icon?: string;

  @ApiPropertyOptional({
    enum: REPEAT_KINDS,
    description: 'regular = bought again and again, once = one-off, charge = tax/fee/delivery',
  })
  @IsOptional()
  @IsIn(REPEAT_KINDS)
  repeat?: RepeatKind;
}

export class TransactionLineItemDto extends LineItemDetailsDto {
  @ApiProperty({ description: 'Line item amount', minimum: 0.01 })
  @IsNumber({}, { message: 'Line item amount must be a number' })
  @Min(0.01, { message: 'Line item amount must be greater than 0' })
  amount: number;

  @ApiPropertyOptional({ description: 'Category ID for this line item', format: 'uuid' })
  @IsOptional()
  @ValidateIf((o) => o.categoryId !== null && o.categoryId !== undefined && o.categoryId !== '')
  @IsUUID('4', { message: 'Line item category ID must be a valid UUID' })
  categoryId?: string;

  @ApiProperty({ description: 'Line item description', maxLength: 500 })
  @IsString({ message: 'Line item description must be a string' })
  @MaxLength(500, { message: 'Line item description must not exceed 500 characters' })
  description: string;

  @ApiPropertyOptional({ description: 'Quantity (defaults to 1)', minimum: 0.0001 })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 4 }, { message: 'Line item quantity must be a number' })
  @Min(0.0001)
  @Max(999999)
  quantity?: number;
}

export class CreateTransactionDto {
  @ApiProperty({ enum: TransactionType, description: 'Type of transaction' })
  @IsEnum(TransactionType, {
    message: 'Type must be one of: income, expense, transfer, settlement',
  })
  type: TransactionType;

  @ApiProperty({
    description:
      'Transaction amount. Required unless lineItems is provided (amount is then ' +
      'derived as their sum). Positive, except an expense may be negative: a refund or ' +
      'cashback credited back against a purchase.',
  })
  @ValidateIf((o) => !o.lineItems?.length)
  @IsNumber({}, { message: 'Amount must be a number' })
  @NotEquals(0, { message: 'Amount must not be zero' })
  amount: number;

  @ApiProperty({ description: 'Transaction description', maxLength: 200 })
  @IsString({ message: 'Description must be a string' })
  @MaxLength(200, { message: 'Description must not exceed 200 characters' })
  description: string;

  @ApiProperty({ description: 'Transaction date' })
  @IsDate({ message: 'Date must be a valid date' })
  @MaxDate(latestTransactionDate, FUTURE_DATE)
  @Type(() => Date)
  date: Date;

  @ApiProperty({ description: 'Account ID', format: 'uuid' })
  @IsUUID('4', { message: 'Account ID must be a valid UUID' })
  accountId: string;

  @ApiPropertyOptional({
    description:
      'Required for a transfer: the account the money goes to (accountId is where it leaves). ' +
      'Paying a credit card bill is a transfer from the bank account to the card.',
    format: 'uuid',
  })
  @IsOptional()
  @IsUUID('4', { message: 'Transfer account ID must be a valid UUID' })
  transferToAccountId?: string;

  @ApiPropertyOptional({
    description:
      'For a refund/cashback (an expense with a negative amount): the purchase it came back ' +
      'from, so that purchase shows its net price',
    format: 'uuid',
  })
  @IsOptional()
  @IsUUID('4', { message: 'Refund purchase ID must be a valid UUID' })
  refundOfTransactionId?: string;

  @ApiPropertyOptional({ description: 'Category ID', format: 'uuid' })
  @IsOptional()
  @ValidateIf((o) => o.categoryId !== null && o.categoryId !== undefined && o.categoryId !== '')
  @IsUUID('4', { message: 'Category ID must be a valid UUID' })
  categoryId?: string;

  @ApiPropertyOptional({
    description: 'Transaction currency code (defaults to the account currency)',
    maxLength: 3,
  })
  @IsOptional()
  @IsString()
  @MaxLength(3, { message: 'Currency code must be 3 characters' })
  currency?: string;

  @ApiPropertyOptional({ description: 'Transaction notes' })
  @IsOptional()
  @IsString()
  @MaxLength(1000, { message: 'Notes must not exceed 1000 characters' })
  notes?: string;

  @ApiPropertyOptional({ description: 'Location where transaction occurred' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  location?: string;

  @ApiPropertyOptional({ description: 'Tag IDs', type: [String] })
  @IsOptional()
  tagIds?: string[];

  @ApiPropertyOptional({ description: 'Additional metadata' })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;

  @ApiPropertyOptional({ enum: TransactionStatus })
  @IsOptional()
  @IsEnum(TransactionStatus)
  status?: TransactionStatus;

  @ApiPropertyOptional({ enum: TransactionScope })
  @IsOptional()
  @IsEnum(TransactionScope)
  scope?: TransactionScope;

  @ApiPropertyOptional({ description: 'Save item for manual review' })
  @IsOptional()
  reviewRequired?: boolean;

  @ApiPropertyOptional({ description: 'Review note or confidence guidance' })
  @IsOptional()
  @IsString()
  reviewNotes?: string;

  @ApiPropertyOptional({
    description: 'Line items for split transactions',
    type: [TransactionLineItemDto],
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => TransactionLineItemDto)
  lineItems?: TransactionLineItemDto[];

  @ApiPropertyOptional({ description: 'Source type', enum: TransactionSource })
  @IsOptional()
  @IsEnum(TransactionSource)
  sourceType?: TransactionSource;

  @ApiPropertyOptional({ description: 'Source ID' })
  @IsOptional()
  @ValidateIf((o) => o.sourceId !== null && o.sourceId !== undefined && o.sourceId !== '')
  @IsUUID('4')
  sourceId?: string | null;

  @ApiPropertyOptional({ description: 'Idempotency key to prevent duplicate creation' })
  @IsOptional()
  @IsString()
  idempotencyKey?: string;

  @ApiPropertyOptional({
    description:
      'Who was paid / who paid ("Swiggy", "Sharma Store"). Optional: a known brand is read from the description when omitted, and stored by its canonical name.',
    maxLength: 255,
  })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  merchantName?: string;

  @ApiPropertyOptional({
    description:
      'Clean, human-friendly title, distinct from the raw description (the bank text). When omitted it is the merchant, else the description.',
    maxLength: 500,
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  name?: string;
}

export class UpdateTransactionDto {
  @ApiPropertyOptional({
    description: 'Expected transaction version for optimistic concurrency checks',
    minimum: 1,
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  version?: number;

  @ApiPropertyOptional({ enum: TransactionType, description: 'Type of transaction' })
  @IsOptional()
  @IsEnum(TransactionType, {
    message: 'Type must be one of: income, expense, transfer, settlement',
  })
  type?: TransactionType;

  @ApiPropertyOptional({
    description: 'Transaction amount; negative only on an expense (a refund or cashback)',
  })
  @IsOptional()
  @IsNumber({}, { message: 'Amount must be a number' })
  @NotEquals(0, { message: 'Amount must not be zero' })
  amount?: number;

  @ApiPropertyOptional({
    description: 'For a transfer: the account the money goes to (accountId is where it leaves)',
    format: 'uuid',
  })
  @IsOptional()
  @ValidateIf((o) => o.transferToAccountId !== null)
  @IsUUID('4', { message: 'Transfer account ID must be a valid UUID' })
  transferToAccountId?: string | null;

  @ApiPropertyOptional({
    description: 'For a refund/cashback: the purchase it came back from; null unlinks it',
    format: 'uuid',
  })
  @IsOptional()
  @ValidateIf((o) => o.refundOfTransactionId !== null)
  @IsUUID('4', { message: 'Refund purchase ID must be a valid UUID' })
  refundOfTransactionId?: string | null;

  @ApiPropertyOptional({ description: 'Transaction description', maxLength: 200 })
  @IsOptional()
  @IsString({ message: 'Description must be a string' })
  @MaxLength(200, { message: 'Description must not exceed 200 characters' })
  description?: string;

  @ApiPropertyOptional({
    description:
      'Who was paid / who paid; null clears it (a known brand in the description then fills it)',
    maxLength: 255,
  })
  @IsOptional()
  @ValidateIf((o) => o.merchantName !== null)
  @IsString()
  @MaxLength(255)
  merchantName?: string | null;

  @ApiPropertyOptional({
    description: 'Clean, human-friendly title; the raw description is kept as it is',
    maxLength: 500,
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  name?: string;

  @ApiPropertyOptional({ description: 'Transaction date' })
  @IsOptional()
  @IsDate({ message: 'Date must be a valid date' })
  @MaxDate(latestTransactionDate, FUTURE_DATE)
  @Type(() => Date)
  date?: Date;

  @ApiPropertyOptional({ description: 'Account ID', format: 'uuid' })
  @IsOptional()
  @IsUUID('4', { message: 'Account ID must be a valid UUID' })
  accountId?: string;

  @ApiPropertyOptional({ description: 'Category ID', format: 'uuid' })
  @IsOptional()
  @ValidateIf((o) => o.categoryId !== null && o.categoryId !== undefined)
  @IsUUID('4', { message: 'Category ID must be a valid UUID' })
  categoryId?: string | null;

  @ApiPropertyOptional({
    description:
      'Line items for split transactions. When provided, this REPLACES the full set of ' +
      'existing line items (not a merge/patch), and the transaction amount is recomputed as ' +
      'their sum. Pass an empty array to remove all line items and fall back to a plain amount.',
    type: [TransactionLineItemDto],
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => TransactionLineItemDto)
  lineItems?: TransactionLineItemDto[];

  @ApiPropertyOptional({
    description: 'Transaction currency code (defaults to the account currency)',
    maxLength: 3,
  })
  @IsOptional()
  @IsString()
  @MaxLength(3, { message: 'Currency code must be 3 characters' })
  currency?: string;

  @ApiPropertyOptional({ description: 'Transaction notes' })
  @IsOptional()
  @IsString()
  @MaxLength(1000, { message: 'Notes must not exceed 1000 characters' })
  notes?: string;

  @ApiPropertyOptional({ description: 'Location where transaction occurred' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  location?: string;

  @ApiPropertyOptional({ description: 'Tag IDs', type: [String] })
  @IsOptional()
  tagIds?: string[];

  @ApiPropertyOptional({ description: 'Additional metadata' })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;

  @ApiPropertyOptional({ enum: TransactionStatus })
  @IsOptional()
  @IsEnum(TransactionStatus)
  status?: TransactionStatus;

  @ApiPropertyOptional({ enum: TransactionScope })
  @IsOptional()
  @IsEnum(TransactionScope)
  scope?: TransactionScope;

  @ApiPropertyOptional({ description: 'Save item for manual review' })
  @IsOptional()
  reviewRequired?: boolean;

  @ApiPropertyOptional({ description: 'Review note or confidence guidance' })
  @IsOptional()
  @IsString()
  reviewNotes?: string | null;

  @ApiPropertyOptional({ description: 'Source type', enum: TransactionSource })
  @IsOptional()
  @IsEnum(TransactionSource)
  sourceType?: TransactionSource;

  @ApiPropertyOptional({ description: 'Source ID' })
  @IsOptional()
  @ValidateIf((o) => o.sourceId !== null && o.sourceId !== undefined && o.sourceId !== '')
  @IsUUID('4')
  sourceId?: string | null;
}

export class GetStatsDto {
  @ApiProperty({ description: 'Start date for stats', example: '2025-01-01' })
  @IsString({ message: 'Start date must be a string in ISO format' })
  startDate: string;

  @ApiProperty({ description: 'End date for stats', example: '2025-12-31' })
  @IsString({ message: 'End date must be a string in ISO format' })
  endDate: string;
}

export interface TransactionFilters {
  startDate?: string;
  endDate?: string;
  /** Comma-separated for several types. */
  type?: TransactionType | string;
  /** Comma-separated for several categories. */
  categoryId?: string;
  /** Comma-separated for several tags. */
  tagId?: string;
  accountId?: string;
  /** Comma-separated account ids; matches the money's own account only (no incoming transfers). */
  accountIds?: string;
  /** Only non-transfer rows with no category and no line items. */
  uncategorized?: boolean | string;
  statementId?: string;
  source?: TransactionSource | string;
  hideSelfTransfers?: boolean | string;
  /** Hide transactions whose size (ignoring sign, so refunds too) is below this. */
  hideBelow?: number | string;
  minAmount?: number | string;
  maxAmount?: number | string;
  limit?: number;
  offset?: number;
  search?: string;
  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
}

export const MAX_BULK_APPLY = 500;

export class BulkTransactionPatchDto extends UpdateTransactionDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID('4')
  id: string;

  @ApiPropertyOptional({ description: 'Category by name; a new one is created under its parent' })
  @IsOptional()
  @IsString()
  category?: string;

  @ApiPropertyOptional({ description: 'Account by name (unknown names are ignored)' })
  @IsOptional()
  @IsString()
  account?: string;

  @ApiPropertyOptional({ description: 'Transfer target account by name' })
  @IsOptional()
  @IsString()
  toAccount?: string;
}

export class BulkNewAccountDto {
  @ApiProperty()
  @IsString()
  @MaxLength(100)
  name: string;

  @ApiProperty({ description: 'Account type, e.g. investment' })
  @IsString()
  type: string;
}

export class BulkNewCategoryDto {
  @ApiProperty()
  @IsString()
  @MaxLength(100)
  name: string;

  @ApiPropertyOptional({ description: 'Parent category name; defaults to "Other"' })
  @IsOptional()
  @IsString()
  parent?: string;
}

export class BulkSplitDto {
  @ApiProperty({ format: 'uuid', description: 'The transaction to split' })
  @IsUUID('4')
  transactionId: string;

  @ApiProperty({ type: [String], description: "People's names (not the caller)" })
  @IsArray()
  @ArrayMinSize(1)
  @IsString({ each: true })
  with: string[];

  @ApiPropertyOptional({ description: 'Group name; omitted â†’ the one-to-one with that person' })
  @IsOptional()
  @IsString()
  group?: string;

  @ApiPropertyOptional({ description: "The caller's part of an expense; omitted â†’ equal split" })
  @IsOptional()
  @IsNumber()
  @Min(0)
  myShare?: number;
}

/** An expense someone else paid for me (no bank row of mine), e.g. bought on a friend's card. */
export class BulkTheyPaidDto {
  @ApiProperty({ description: 'Who paid (one person, not the caller)' })
  @IsString()
  paidBy: string;

  @ApiPropertyOptional({ description: 'Group name; omitted â†’ the one-to-one with that person' })
  @IsOptional()
  @IsString()
  group?: string;

  @ApiProperty({ description: 'What was bought' })
  @IsString()
  @MaxLength(500)
  name: string;

  @ApiProperty()
  @IsNumber()
  @Min(0.01)
  amount: number;

  @ApiProperty({ example: '2026-08-15' })
  @IsDateString()
  date: string;

  @ApiPropertyOptional({ description: "The caller's part; omitted â†’ all of it" })
  @IsOptional()
  @IsNumber()
  @Min(0)
  myShare?: number;
}

export class BulkApplyTransactionsDto {
  @ApiPropertyOptional({
    type: [BulkTransactionPatchDto],
    description: 'Per-transaction patches â€” only the fields present are changed',
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(MAX_BULK_APPLY)
  @ValidateNested({ each: true })
  @Type(() => BulkTransactionPatchDto)
  updates?: BulkTransactionPatchDto[];

  @ApiPropertyOptional({ type: [String], description: 'Transaction ids to delete' })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(MAX_BULK_APPLY)
  @IsUUID('4', { each: true })
  deleteIds?: string[];

  @ApiPropertyOptional({ type: [BulkNewAccountDto], description: 'Accounts to create first' })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BulkNewAccountDto)
  newAccounts?: BulkNewAccountDto[];

  @ApiPropertyOptional({ type: [BulkNewCategoryDto], description: 'Parents for new categories' })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BulkNewCategoryDto)
  newCategories?: BulkNewCategoryDto[];

  @ApiPropertyOptional({
    type: [BulkSplitDto],
    description: 'Splits with people/groups, applied after the edits (each reports its own error)',
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(MAX_BULK_APPLY)
  @ValidateNested({ each: true })
  @Type(() => BulkSplitDto)
  splits?: BulkSplitDto[];

  @ApiPropertyOptional({
    type: [BulkTheyPaidDto],
    description: 'Expenses people paid for me, added to our one-to-one or group',
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(MAX_BULK_APPLY)
  @ValidateNested({ each: true })
  @Type(() => BulkTheyPaidDto)
  theyPaid?: BulkTheyPaidDto[];
}

export class SettleTradesDto {
  @ApiProperty({
    type: [String],
    description:
      'Bank-side income/expense rows of trading: money sent to and received from the broker',
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(MAX_BULK_APPLY)
  @IsUUID('4', { each: true })
  transactionIds: string[];

  @ApiProperty({ format: 'uuid', description: 'The trading/demat account the money moved to/from' })
  @IsUUID('4')
  tradingAccountId: string;

  @ApiPropertyOptional({
    description:
      'The trades are closed: record received âˆ’ sent as one profit (income) or loss (expense)',
  })
  @IsOptional()
  @IsBoolean()
  bookProfitLoss?: boolean;
}

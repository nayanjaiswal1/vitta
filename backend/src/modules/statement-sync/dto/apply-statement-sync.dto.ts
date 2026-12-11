import {
  ArrayMaxSize,
  IsArray,
  IsDateString,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import {
  MAX_AMOUNT,
  MAX_STATEMENTS,
  MAX_STATEMENT_ROWS,
  NEW_ACCOUNT_TYPES,
} from '../statement-format';

import { MAX_LINE_ITEMS } from '../../transactions/line-items';
import { LineItemDetailsDto } from '../../transactions/dto/transaction.dto';

const TX_TYPES = ['income', 'expense'] as const;

/** An invoice item; becomes a line item (category matched by name, fitted to the amount). */
export class SyncItemDto extends LineItemDetailsDto {
  @IsString()
  @MaxLength(500)
  description: string;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  @Max(MAX_AMOUNT)
  amount: number;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 4 })
  @Min(0.0001)
  @Max(999999)
  quantity?: number;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  category?: string;
}
const KEY_PATTERN = /^new:\d{1,3}$/;

/** An account the file names that the user chose to create; creates refer to it by `key`. */
export class SyncNewAccountDto {
  @Matches(KEY_PATTERN)
  key: string;

  @IsString()
  @MinLength(1)
  @MaxLength(100)
  name: string;

  @IsIn(NEW_ACCOUNT_TYPES)
  type: (typeof NEW_ACCOUNT_TYPES)[number];

  @IsOptional()
  @Matches(/^[A-Z]{3}$/)
  currency?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  bankName?: string;

  @IsOptional()
  @Matches(/^\d{1,4}$/)
  accountNumberLast4?: string;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(-MAX_AMOUNT)
  @Max(MAX_AMOUNT)
  openingBalance?: number;
}

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/;

export class SyncCreateDto {
  /** An existing account — or omit it and set `newAccountKey` for one created in this apply. */
  @ValidateIf((o) => !o.newAccountKey)
  @IsUUID('4')
  accountId?: string;

  @ValidateIf((o) => !o.accountId)
  @Matches(KEY_PATTERN)
  newAccountKey?: string;

  @IsDateString({ strict: true })
  date: string;

  @IsOptional()
  @Matches(TIME_PATTERN)
  time?: string;

  @IsString()
  @MaxLength(500)
  description: string;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  @Max(MAX_AMOUNT)
  amount: number;

  @IsIn(TX_TYPES)
  type: (typeof TX_TYPES)[number];

  @IsOptional()
  @IsString()
  @MaxLength(120)
  referenceNumber?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;

  /** Chosen in review (by hand or AI-suggested); must be one of the user's categories. */
  @IsOptional()
  @IsUUID('4')
  categoryId?: string;

  /** The AI's category path ("Parent > Child") when none of the user's categories matched: created on apply. */
  @IsOptional()
  @IsString()
  @MaxLength(300)
  categoryName?: string;

  /** A person with no ledger yet: their one-to-one ledger is found or created on apply. */
  @IsOptional()
  @IsString()
  @MaxLength(120)
  personName?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(MAX_LINE_ITEMS)
  @ValidateNested({ each: true })
  @Type(() => SyncItemDto)
  items?: SyncItemDto[];

  /** The shop/app paid, as the AI named it; saved as the transaction's merchant. */
  @IsOptional()
  @IsString()
  @MaxLength(255)
  merchant?: string;

  /** Where it was bought (store branch, area, city), when printed. */
  @IsOptional()
  @IsString()
  @MaxLength(255)
  location?: string;

  /**
   * The line is one side of a transfer with this account (e.g. a card bill paid from the bank):
   * it is saved as one transfer row instead of an expense/income. `type` gives the direction
   * for `accountId` — expense = money left it.
   */
  @IsOptional()
  @IsUUID('4')
  transferAccountId?: string;

  /** The transfer's other account is one of `newAccounts` (by key): resolved once it is created. */
  @IsOptional()
  @IsString()
  @MaxLength(60)
  transferNewAccountKey?: string;

  /** The transfer's other side already exists (as a plain expense/income): convert that row. */
  @IsOptional()
  @IsUUID('4')
  existingTransactionId?: string;

  /**
   * The line is money paid to (expense) or received from (income) a person: saved as a
   * settlement in this one-to-one ledger, so it counts toward what they owe, not as spending.
   */
  @IsOptional()
  @IsUUID('4')
  personGroupId?: string;

  /** The line's twin was recorded on another account: move that row here instead of adding. */
  @IsOptional()
  @IsUUID('4')
  moveTransactionId?: string;
}

/** Only the fields a statement is authoritative for; description/category stay the user's. */
export class SyncUpdateDto {
  @IsUUID('4')
  transactionId: string;

  @IsOptional()
  @IsDateString({ strict: true })
  date?: string;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  @Max(MAX_AMOUNT)
  amount?: number;

  @IsOptional()
  @IsIn(TX_TYPES)
  type?: (typeof TX_TYPES)[number];

  /** Itemise a transaction that has no line items yet (e.g. its invoice arrived later). */
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(MAX_LINE_ITEMS)
  @ValidateNested({ each: true })
  @Type(() => SyncItemDto)
  items?: SyncItemDto[];
}

/** The statement's balance at the end of `date`; the account's balance is set to match it. */
export class SyncBalanceDto {
  @ValidateIf((o) => !o.newAccountKey)
  @IsUUID('4')
  accountId?: string;

  @ValidateIf((o) => !o.accountId)
  @Matches(KEY_PATTERN)
  newAccountKey?: string;

  @IsDateString({ strict: true })
  date: string;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(-MAX_AMOUNT)
  @Max(MAX_AMOUNT)
  amount: number;
}

export class ApplyStatementSyncDto {
  /** Shown in the upload history, usually the file name. */
  @IsOptional()
  @IsString()
  @MaxLength(255)
  label?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(MAX_STATEMENTS)
  @ValidateNested({ each: true })
  @Type(() => SyncNewAccountDto)
  newAccounts?: SyncNewAccountDto[];

  @IsArray()
  @ArrayMaxSize(MAX_STATEMENT_ROWS)
  @ValidateNested({ each: true })
  @Type(() => SyncCreateDto)
  creates: SyncCreateDto[];

  @IsArray()
  @ArrayMaxSize(MAX_STATEMENT_ROWS)
  @ValidateNested({ each: true })
  @Type(() => SyncUpdateDto)
  updates: SyncUpdateDto[];

  @IsArray()
  @ArrayMaxSize(MAX_STATEMENT_ROWS)
  @IsUUID('4', { each: true })
  deletes: string[];

  /** App transactions the statement confirms as they are (matched lines); marked verified. */
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(MAX_STATEMENT_ROWS * MAX_STATEMENTS)
  @IsUUID('4', { each: true })
  verifiedIds?: string[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(MAX_STATEMENTS)
  @ValidateNested({ each: true })
  @Type(() => SyncBalanceDto)
  balances?: SyncBalanceDto[];

  /** Accounts the client has fully aligned with their statement; they get marked reconciled. */
  @IsArray()
  @ArrayMaxSize(MAX_STATEMENTS)
  @IsUUID('4', { each: true })
  reconciledAccountIds: string[];
}

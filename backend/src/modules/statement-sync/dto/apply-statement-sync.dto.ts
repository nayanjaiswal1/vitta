import {
  ArrayMaxSize,
  IsArray,
  IsDateString,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { MAX_STATEMENT_ROWS } from '../statement-format';

const TX_TYPES = ['income', 'expense'] as const;

export class SyncCreateDto {
  @IsUUID('4')
  accountId: string;

  @IsDateString({ strict: true })
  date: string;

  @IsString()
  @MaxLength(500)
  description: string;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  amount: number;

  @IsIn(TX_TYPES)
  type: (typeof TX_TYPES)[number];

  @IsOptional()
  @IsString()
  @MaxLength(120)
  referenceNumber?: string;

  /**
   * The line is one side of a transfer with this account (e.g. a card bill paid from the bank):
   * it is saved as one transfer row instead of an expense/income. `type` gives the direction
   * for `accountId` — expense = money left it.
   */
  @IsOptional()
  @IsUUID('4')
  transferAccountId?: string;

  /** The transfer's other side already exists (as a plain expense/income): convert that row. */
  @IsOptional()
  @IsUUID('4')
  existingTransactionId?: string;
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
  amount?: number;

  @IsOptional()
  @IsIn(TX_TYPES)
  type?: (typeof TX_TYPES)[number];
}

export class ApplyStatementSyncDto {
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

  /** Accounts the client has fully aligned with their statement; they get marked reconciled. */
  @IsArray()
  @IsUUID('4', { each: true })
  reconciledAccountIds: string[];
}

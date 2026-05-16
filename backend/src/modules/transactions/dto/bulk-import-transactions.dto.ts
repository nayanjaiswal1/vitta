import {
  IsString,
  IsNotEmpty,
  IsUUID,
  IsArray,
  IsOptional,
  IsBoolean,
  IsNumber,
  IsEnum,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class BulkImportTransactionDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  date: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  description: string;

  @ApiProperty()
  @IsNumber()
  amount: number;

  @ApiProperty({ enum: ['debit', 'credit'] })
  @IsEnum(['debit', 'credit'])
  type: 'debit' | 'credit';

  @ApiProperty({ required: false })
  @IsNumber()
  @IsOptional()
  balance?: number;

  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  reference?: string;

  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  category?: string;

  // User edits
  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  editedDescription?: string;

  @ApiProperty({ required: false })
  @IsNumber()
  @IsOptional()
  editedAmount?: number;

  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  editedDate?: string;

  @ApiProperty({ enum: ['debit', 'credit'], required: false })
  @IsEnum(['debit', 'credit'])
  @IsOptional()
  editedType?: 'debit' | 'credit';

  // Categorization
  @ApiProperty({ enum: ['income', 'expense', 'transfer', 'lend', 'borrow'], required: false })
  @IsEnum(['income', 'expense', 'transfer', 'lend', 'borrow'])
  @IsOptional()
  transactionType?: 'income' | 'expense' | 'transfer' | 'lend' | 'borrow';

  @ApiProperty({ required: false })
  @IsUUID()
  @IsOptional()
  categoryId?: string;

  @ApiProperty({ required: false })
  @IsUUID()
  @IsOptional()
  transferToAccountId?: string;

  @ApiProperty({ type: [String], required: false })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  tags?: string[];

  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  notes?: string;

  // Flags
  @ApiProperty({ required: false })
  @IsBoolean()
  @IsOptional()
  skip?: boolean;

  @ApiProperty({ required: false })
  @IsBoolean()
  @IsOptional()
  isSelfTransfer?: boolean;

  @ApiProperty({ required: false })
  @IsNumber()
  @IsOptional()
  linkedTransactionIndex?: number;

  // Link to lend/borrow/group entities
  @ApiProperty({ required: false })
  @IsUUID()
  @IsOptional()
  lendBorrowId?: string;

  @ApiProperty({ required: false })
  @IsUUID()
  @IsOptional()
  groupTransactionId?: string;
}

export class BulkImportTransactionsDto {
  @ApiProperty({ description: 'Account ID to import transactions into' })
  @IsUUID()
  @IsNotEmpty()
  accountId: string;

  @ApiProperty({ description: 'Statement processing request ID' })
  @IsUUID()
  @IsNotEmpty()
  importLogId: string;

  @ApiProperty({ type: [BulkImportTransactionDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BulkImportTransactionDto)
  transactions: BulkImportTransactionDto[];

  @ApiProperty({ required: false, default: true })
  @IsBoolean()
  @IsOptional()
  createStatementTag?: boolean;

  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  statementTagName?: string;
}

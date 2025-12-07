import {
  IsArray,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export enum MessageIntent {
  CREATE_TRANSACTION = 'create_transaction',
  QUERY = 'query',
  ANALYSIS = 'analysis',
  GROUP_OPERATION = 'group_operation',
  SETTINGS = 'settings',
  HELP = 'help',
  UNKNOWN = 'unknown',
}

export enum TransactionType {
  EXPENSE = 'expense',
  INCOME = 'income',
  TRANSFER = 'transfer',
  GROUP_EXPENSE = 'group_expense',
}

export enum SplitMethod {
  EQUAL = 'equal',
  CUSTOM = 'custom',
  PERCENTAGE = 'percentage',
  SHARES = 'shares',
  FULL = 'full',
}

export class ExtractedEntity {
  @ApiProperty({ description: 'Type of entity' })
  type: 'mention' | 'hashtag' | 'amount' | 'date' | 'account' | 'split';

  @ApiProperty({ description: 'Raw value as appeared in message' })
  raw: string;

  @ApiProperty({ description: 'Normalized/resolved value' })
  value: any;

  @ApiProperty({ description: 'Position in original message' })
  position?: { start: number; end: number };

  @ApiProperty({ description: 'Confidence score 0-1' })
  confidence?: number;
}

export class ParsedMessageDto {
  @ApiProperty({ description: 'Original user message' })
  @IsString()
  @IsNotEmpty()
  originalMessage: string;

  @ApiProperty({ description: 'Detected intent', enum: MessageIntent })
  @IsEnum(MessageIntent)
  intent: MessageIntent;

  @ApiProperty({
    description: 'Transaction type if intent is create_transaction',
    enum: TransactionType,
  })
  @IsOptional()
  @IsEnum(TransactionType)
  transactionType?: TransactionType;

  @ApiProperty({ description: 'Extracted amount' })
  @IsOptional()
  @IsNumber()
  amount?: number;

  @ApiProperty({ description: 'Currency symbol or code' })
  @IsOptional()
  @IsString()
  currency?: string;

  @ApiProperty({ description: 'Detected description/note' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ description: 'Extracted @mentions (usernames, group names, contact names)' })
  @IsOptional()
  @IsArray()
  mentions?: string[];

  @ApiProperty({ description: 'Extracted #hashtags (tags)' })
  @IsOptional()
  @IsArray()
  hashtags?: string[];

  @ApiProperty({ description: 'Detected split method', enum: SplitMethod })
  @IsOptional()
  @IsEnum(SplitMethod)
  splitMethod?: SplitMethod;

  @ApiProperty({ description: 'Detected date/time' })
  @IsOptional()
  date?: Date;

  @ApiProperty({ description: 'Natural language date expression' })
  @IsOptional()
  @IsString()
  dateExpression?: string;

  @ApiProperty({ description: 'Referenced account name or alias' })
  @IsOptional()
  @IsString()
  accountReference?: string;

  @ApiProperty({ description: 'All extracted entities' })
  @IsOptional()
  @IsArray()
  entities?: ExtractedEntity[];

  @ApiProperty({ description: 'Confidence score for the overall parse (0-1)' })
  @IsOptional()
  @IsNumber()
  confidence?: number;

  @ApiProperty({ description: 'Additional metadata' })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

export class LinkedEntityDto {
  @ApiProperty({ description: 'Type of entity' })
  type: 'user' | 'group' | 'contact' | 'tag' | 'category' | 'account';

  @ApiProperty({ description: 'Entity ID in database' })
  id: string;

  @ApiProperty({ description: 'Display name' })
  name: string;

  @ApiProperty({ description: 'Original reference in message' })
  originalReference: string;

  @ApiProperty({ description: 'Match confidence 0-1' })
  confidence: number;
}

export class EnrichedMessageDto extends ParsedMessageDto {
  @ApiProperty({ description: 'Linked entities with database IDs' })
  @IsOptional()
  @IsArray()
  linkedEntities?: LinkedEntityDto[];

  @ApiProperty({ description: 'Resolved account ID' })
  @IsOptional()
  @IsString()
  accountId?: string;

  @ApiProperty({ description: 'Resolved category ID' })
  @IsOptional()
  @IsString()
  categoryId?: string;

  @ApiProperty({ description: 'Resolved tag IDs' })
  @IsOptional()
  @IsArray()
  tagIds?: string[];

  @ApiProperty({ description: 'Resolved group ID' })
  @IsOptional()
  @IsString()
  groupId?: string;

  @ApiProperty({ description: 'Resolved participant user IDs' })
  @IsOptional()
  @IsArray()
  participantIds?: string[];

  @ApiProperty({ description: 'Conversation context used' })
  @IsOptional()
  @IsObject()
  context?: Record<string, any>;
}

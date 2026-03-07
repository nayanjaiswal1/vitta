import { IsString, IsOptional, IsArray, IsBoolean, IsInt, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class SendMessageDto {
  @ApiProperty({ example: 'Add 50 expense for groceries at Walmart' })
  @IsString()
  message: string;

  @ApiPropertyOptional({ example: 'uuid' })
  @IsOptional()
  @IsString()
  conversationId?: string;

  @ApiPropertyOptional({ example: { accountId: 'uuid' } })
  @IsOptional()
  context?: Record<string, any>;
}

export class CreateConversationDto {
  @ApiPropertyOptional({ example: 'Budget Planning' })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional()
  @IsOptional()
  metadata?: Record<string, any>;
}

export class UpdateConversationDto {
  @ApiPropertyOptional({ example: 'Updated Conversation Title' })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isArchived?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  metadata?: Record<string, any>;
}

export class GetConversationsDto {
  @ApiPropertyOptional({ example: 10, default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number = 20;

  @ApiPropertyOptional({ example: 0, default: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  offset?: number = 0;

  @ApiPropertyOptional({ example: false, default: false })
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  includeArchived?: boolean = false;
}

export class GetMessagesDto {
  @ApiPropertyOptional({ example: 50, default: 50 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number = 50;

  @ApiPropertyOptional({ example: 0, default: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  offset?: number = 0;
}

export class ProcessCommandDto {
  @ApiProperty({ example: 'create transaction' })
  @IsString()
  command: string;

  @ApiProperty({ example: { description: 'Coffee', amount: 5.5 } })
  params: Record<string, any>;
}

export class ProcessDocumentDto {
  @ApiPropertyOptional({ example: 'uuid' })
  @IsOptional()
  @IsString()
  conversationId?: string;

  @ApiPropertyOptional({ example: 'uuid' })
  @IsOptional()
  @IsString()
  accountId?: string;

  @ApiPropertyOptional({ example: 'openai', enum: ['openai', 'gemini', 'ocr_space'] })
  @IsOptional()
  @IsString()
  provider?: string;
}

export class ConfirmProcessedDocumentDto {
  @ApiProperty({ example: 'uuid' })
  @IsString()
  requestId: string;

  @ApiPropertyOptional({ example: 'uuid' })
  @IsOptional()
  @IsString()
  responseId?: string;

  @ApiProperty({ example: 'uuid' })
  @IsString()
  accountId: string;

  @ApiPropertyOptional({ example: 'uuid' })
  @IsOptional()
  @IsString()
  conversationId?: string;

  @ApiPropertyOptional({ example: { amount: 42.5, merchantName: 'Cafe' } })
  @IsOptional()
  extractedData?: Record<string, any>;
}

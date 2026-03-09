import { IsOptional, IsBoolean, IsString, IsUUID, IsEnum, IsArray } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { DocumentProcessingProvider } from '@database/entities/document-processing-request.entity';

export enum StatementProcessingMethod {
  AUTO = 'auto', // Try regex first, fallback to AI
  REGEX = 'regex', // Force regex-based parsing
  AI = 'ai', // Force AI-based parsing (Gemini/OpenAI) - DEFAULT for better accuracy
}

export class ProcessStatementWithPasswordDto {
  @ApiPropertyOptional({
    description: 'Password for password-protected PDF',
    example: 'JohnDoe1990',
  })
  @IsOptional()
  @IsString()
  password?: string;

  @ApiPropertyOptional({
    description: 'Remember this password for future uploads on this account',
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  rememberPassword?: boolean;

  @ApiPropertyOptional({
    description: 'Account ID to associate with this statement (for password storage)',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @IsOptional()
  @IsUUID()
  accountId?: string;

  @ApiPropertyOptional({
    description: 'Auto-generate passwords from user data (name, DOB) and attempt unlock',
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  autoGeneratePasswords?: boolean;

  @ApiPropertyOptional({
    description: 'Processing method to use',
    enum: StatementProcessingMethod,
    default: StatementProcessingMethod.AI,
  })
  @IsOptional()
  @IsEnum(StatementProcessingMethod)
  processingMethod?: StatementProcessingMethod;

  @ApiPropertyOptional({
    description: 'Preferred AI provider when AI parsing is used',
    enum: [DocumentProcessingProvider.OPENAI, DocumentProcessingProvider.GEMINI],
  })
  @IsOptional()
  @IsEnum(DocumentProcessingProvider)
  aiProvider?: DocumentProcessingProvider.OPENAI | DocumentProcessingProvider.GEMINI;

  @ApiPropertyOptional({
    description: 'Store extraction data for future model training',
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  storeTrainingData?: boolean;

  @ApiPropertyOptional({
    description: 'Additional password hints (e.g., account holder name, custom passwords)',
    example: ['JohnSmith', 'MyBank123'],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  passwordHints?: string[];

  @ApiPropertyOptional({
    description: 'Bypass wrong-account validation after explicit user confirmation',
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  overrideWrongAccount?: boolean;
}

export class RetryStatementPasswordDto {
  @ApiProperty({
    description: 'Password to try for unlocking the PDF',
    example: 'JohnDoe1990',
  })
  @IsString()
  password: string;

  @ApiPropertyOptional({
    description: 'Remember this password for future uploads',
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  rememberPassword?: boolean;
}

export class StatementPasswordAttemptResult {
  @ApiProperty({
    description: 'Whether unlock was successful',
  })
  success: boolean;

  @ApiProperty({
    description: 'Number of passwords attempted',
  })
  attemptsCount: number;

  @ApiPropertyOptional({
    description: 'Password that successfully unlocked the PDF (masked)',
  })
  passwordUsed?: string;

  @ApiPropertyOptional({
    description: 'Error message if all attempts failed',
  })
  error?: string;
}

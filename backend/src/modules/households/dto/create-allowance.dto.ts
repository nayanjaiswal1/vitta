import {
  IsNumber,
  IsEnum,
  IsUUID,
  IsString,
  IsBoolean,
  IsOptional,
  IsDateString,
  Min,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { AllowanceFrequency } from '../entities/allowance.entity';

export class CreateAllowanceDto {
  @ApiProperty({
    description: 'Allowance amount',
    example: 50.0,
    minimum: 0.01,
  })
  @IsNumber()
  @Min(0.01)
  amount: number;

  @ApiProperty({
    description: 'Payment frequency',
    enum: AllowanceFrequency,
    example: AllowanceFrequency.WEEKLY,
  })
  @IsEnum(AllowanceFrequency)
  frequency: AllowanceFrequency;

  @ApiProperty({
    description: 'Member ID who receives the allowance',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  memberId: string;

  @ApiPropertyOptional({
    description: 'Description of the allowance',
    example: 'Weekly pocket money',
    maxLength: 200,
  })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  description?: string;

  @ApiPropertyOptional({
    description: 'Whether to automatically create transactions',
    example: true,
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  autoCreate?: boolean;

  @ApiPropertyOptional({
    description: 'Account ID for payout (required if autoCreate is true)',
    example: '123e4567-e89b-12d3-a456-426614174001',
  })
  @ValidateIf((o) => o.autoCreate === true)
  @IsUUID()
  payoutAccountId?: string;

  @ApiPropertyOptional({
    description: 'Start date for the allowance',
    example: '2024-01-01',
  })
  @IsOptional()
  @IsDateString()
  startDate?: Date;

  @ApiPropertyOptional({
    description: 'Next payment date (calculated if not provided)',
    example: '2024-01-08',
  })
  @IsOptional()
  @IsDateString()
  nextPaymentDate?: Date;
}

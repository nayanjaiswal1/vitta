import {
  IsNumber,
  IsEnum,
  IsUUID,
  IsOptional,
  Min,
  Max,
  IsDateString,
  ValidateIf,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { LimitPeriod, LimitType } from '../entities/spending-limit.entity';

export class CreateSpendingLimitDto {
  @ApiProperty({
    description: 'Spending limit amount',
    example: 500.0,
    minimum: 0.01,
  })
  @IsNumber()
  @Min(0.01)
  amount: number;

  @ApiProperty({
    description: 'Time period for the limit',
    enum: LimitPeriod,
    example: LimitPeriod.MONTHLY,
  })
  @IsEnum(LimitPeriod)
  period: LimitPeriod;

  @ApiProperty({
    description: 'How strictly to enforce the limit',
    enum: LimitType,
    example: LimitType.SOFT,
  })
  @IsEnum(LimitType)
  type: LimitType;

  @ApiPropertyOptional({
    description: 'Category ID to limit (optional)',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @ApiPropertyOptional({
    description: 'Account ID to limit (optional)',
    example: '123e4567-e89b-12d3-a456-426614174001',
  })
  @IsOptional()
  @IsUUID()
  accountId?: string;

  @ApiPropertyOptional({
    description: 'Member ID to limit (optional)',
    example: '123e4567-e89b-12d3-a456-426614174002',
  })
  @IsOptional()
  @IsUUID()
  memberId?: string;

  @ApiPropertyOptional({
    description: 'Notification threshold percentage (0-100)',
    example: 80,
    minimum: 0,
    maximum: 100,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  notificationThreshold?: number;

  @ApiPropertyOptional({
    description: 'Start date (required if period is CUSTOM)',
    example: '2024-01-01',
  })
  @ValidateIf((o) => o.period === LimitPeriod.CUSTOM)
  @IsDateString()
  startDate?: Date;

  @ApiPropertyOptional({
    description: 'End date (required if period is CUSTOM)',
    example: '2024-12-31',
  })
  @ValidateIf((o) => o.period === LimitPeriod.CUSTOM)
  @IsDateString()
  endDate?: Date;
}

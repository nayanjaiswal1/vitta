import {
  IsString,
  IsBoolean,
  IsOptional,
  IsEnum,
  IsArray,
  IsDateString,
  IsObject,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { SubscriptionTier } from '@database/entities';

export class CreateFeatureFlagDto {
  @ApiProperty({ example: 'NEW_FEATURE' })
  @IsString()
  key: string;

  @ApiProperty({ example: 'New Feature' })
  @IsString()
  name: string;

  @ApiPropertyOptional({ example: 'Description of the feature' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ example: 'Core Financial' })
  @IsOptional()
  @IsString()
  category?: string;

  @ApiProperty({
    example: ['PREMIUM', 'ENTERPRISE'],
    enum: SubscriptionTier,
    isArray: true,
  })
  @IsArray()
  @IsEnum(SubscriptionTier, { each: true })
  tiers: SubscriptionTier[];
}

export class UpdateFeatureFlagDto {
  @ApiPropertyOptional({ example: 'Updated Feature Name' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ example: 'Updated description' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ example: 'Core Financial' })
  @IsOptional()
  @IsString()
  category?: string;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({
    example: ['PREMIUM', 'ENTERPRISE'],
    enum: SubscriptionTier,
    isArray: true,
  })
  @IsOptional()
  @IsArray()
  @IsEnum(SubscriptionTier, { each: true })
  tiers?: SubscriptionTier[];
}

export class SetUserOverrideDto {
  @ApiProperty({ example: 'AI_ASSISTANT' })
  @IsString()
  featureKey: string;

  @ApiProperty({ example: true })
  @IsBoolean()
  isEnabled: boolean;

  @ApiPropertyOptional({ example: 'Special access for beta testing' })
  @IsOptional()
  @IsString()
  reason?: string;

  @ApiPropertyOptional({ example: '2024-12-31T23:59:59Z' })
  @IsOptional()
  @IsDateString()
  expiresAt?: Date;
}

export class BatchUserOverrideDto {
  @ApiProperty({
    example: { AI_ASSISTANT: true, DASHBOARD: false },
    description: 'Map of feature keys to enabled status',
  })
  @IsObject()
  overrides: Record<string, boolean>;

  @ApiPropertyOptional({ example: 'Bulk update for testing' })
  @IsOptional()
  @IsString()
  reason?: string;
}

import {
  IsDateString,
  IsOptional,
  IsEnum,
  IsString,
  IsUUID,
  Matches,
  IsNotEmpty,
  MaxLength,
  IsNumber,
  Min,
  IsPositive,
  IsIn,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ITEM_ICON_VOCABULARY } from '../../ai/dto/ai.dto';

export enum DateRangePreset {
  THIS_MONTH = 'this_month',
  LAST_MONTH = 'last_month',
  THIS_QUARTER = 'this_quarter',
  LAST_QUARTER = 'last_quarter',
  THIS_YEAR = 'this_year',
  LAST_YEAR = 'last_year',
  LAST_30_DAYS = 'last_30_days',
  LAST_90_DAYS = 'last_90_days',
  LAST_365_DAYS = 'last_365_days',
  CUSTOM = 'custom',
}

export class DateRangeQueryDto {
  @ApiPropertyOptional({ enum: DateRangePreset, example: DateRangePreset.THIS_MONTH })
  @IsOptional()
  @IsEnum(DateRangePreset)
  preset?: DateRangePreset;

  @ApiPropertyOptional({ example: '2025-01-01' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ example: '2025-01-31' })
  @IsOptional()
  @IsDateString()
  endDate?: string;
}

export class CategoryAnalyticsQueryDto extends DateRangeQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  categoryId?: string;
}

export class AccountAnalyticsQueryDto extends DateRangeQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  accountId?: string;
}

export class SalaryFlowQueryDto {
  @ApiPropertyOptional({
    description: 'Month (YYYY-MM); defaults to the current month',
    example: '2026-09',
  })
  @IsOptional()
  @Matches(/^\d{4}-(0[1-9]|1[0-2])$/, { message: 'month must be YYYY-MM' })
  month?: string;

  @ApiPropertyOptional({
    description: 'Salary account; defaults to the account that received the most income that month',
    format: 'uuid',
  })
  @IsOptional()
  @IsUUID('4')
  accountId?: string;
}

/** A price noted without buying, to compare later (Purchases page, MCP price_note_add). */
export class CreatePriceNoteDto {
  @ApiProperty({ example: 'Amul Taaza Milk 1L' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  product!: string;

  @ApiProperty({ description: 'Price for `quantity` units', example: 66 })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 4 })
  @Min(0)
  price!: number;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @IsPositive()
  quantity?: number;

  @ApiPropertyOptional({ example: '1 L' })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  unit?: string;

  @ApiPropertyOptional({ example: 'DMart' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  merchant?: string;

  @ApiPropertyOptional({ example: 'Baner, Pune' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  location?: string;

  @ApiPropertyOptional({ enum: ITEM_ICON_VOCABULARY })
  @IsOptional()
  @IsIn(ITEM_ICON_VOCABULARY)
  icon?: string;

  @ApiPropertyOptional({ example: 'Groceries' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  category?: string;

  @ApiPropertyOptional({ description: 'YYYY-MM-DD; defaults to today' })
  @IsOptional()
  @IsDateString()
  notedOn?: string;
}

import {
  IsString,
  IsNumber,
  IsDateString,
  IsUUID,
  IsOptional,
  IsBoolean,
  IsArray,
  ValidateNested,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class UpsertBalanceSnapshotDto {
  @ApiProperty()
  @IsUUID()
  accountId: string;

  @ApiProperty({ example: '2026-01-15' })
  @IsDateString()
  date: string;

  @ApiProperty({ example: 5000.5 })
  @IsNumber()
  balance: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;
}

export class BulkUpsertSnapshotDto {
  @ApiProperty({ type: [UpsertBalanceSnapshotDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => UpsertBalanceSnapshotDto)
  snapshots: UpsertBalanceSnapshotDto[];
}

export class CalculateSnapshotsDto {
  @ApiProperty({ example: 2026 })
  @IsNumber()
  year: number;

  @ApiProperty({ example: 1 })
  @IsNumber()
  month: number;
}

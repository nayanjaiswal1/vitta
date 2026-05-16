import { IsOptional, IsEnum, IsBoolean, IsString, IsNumber, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { ReportKind } from '@database/entities';

export class QueryReportsDto {
  @IsOptional()
  @IsEnum(ReportKind)
  kind?: ReportKind;

  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  isScheduled?: boolean;

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Type(() => Number)
  page?: number = 1;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Type(() => Number)
  limit?: number = 20;
}

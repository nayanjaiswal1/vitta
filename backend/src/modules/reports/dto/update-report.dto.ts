import { IsString, IsEnum, IsObject, IsOptional, IsBoolean } from 'class-validator';
import { ReportKind, ReportFormat } from '@database/entities';

export class UpdateReportDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsEnum(ReportKind)
  kind?: ReportKind;

  @IsOptional()
  @IsEnum(ReportFormat)
  format?: ReportFormat;

  @IsOptional()
  @IsObject()
  config?: Record<string, unknown>;

  @IsOptional()
  @IsBoolean()
  isScheduled?: boolean;

  @IsOptional()
  @IsString()
  recurrenceRuleId?: string;
}

import { IsString, IsEnum, IsObject, IsOptional, IsBoolean } from 'class-validator';
import { ReportKind, ReportFormat } from '@database/entities';

export class CreateReportDto {
  @IsString()
  name: string;

  @IsEnum(ReportKind)
  kind: ReportKind;

  @IsEnum(ReportFormat)
  format: ReportFormat;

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

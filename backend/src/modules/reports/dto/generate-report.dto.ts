import { IsEnum, IsOptional, IsString, IsObject, Matches } from 'class-validator';
import { ReportFormat } from '@database/entities';

export class GenerateReportDto {
  @IsEnum(ReportFormat)
  format: ReportFormat;

  /** YYYY-MM: run a monthly report for that month instead of the current one. */
  @IsOptional()
  @Matches(/^\d{4}-(0[1-9]|1[0-2])$/, { message: 'month must be YYYY-MM' })
  month?: string;

  @IsOptional()
  @IsString()
  emailTo?: string;

  @IsOptional()
  @IsObject()
  overrideConfig?: Record<string, any>;
}

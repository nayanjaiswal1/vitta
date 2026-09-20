import { IsNotEmpty, IsString, IsDateString, IsNumber, IsOptional, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class StartReconciliationDto {
  @IsNotEmpty()
  @IsString()
  accountId: string;

  @IsNotEmpty()
  @IsDateString()
  startDate: string;

  @IsNotEmpty()
  @IsDateString()
  endDate: string;

  // The entity enforces statement_balance >= 0 at the DB level (statements show the
  // closing balance as a magnitude); validating here turns a bad value into a clean
  // 400 instead of an unhandled Postgres CHECK-constraint failure (500).
  @IsNotEmpty()
  @IsNumber()
  @Min(0)
  @Type(() => Number)
  statementBalance: number;

  @IsOptional()
  @IsString()
  notes?: string;
}

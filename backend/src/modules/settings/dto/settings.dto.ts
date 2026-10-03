import {
  IsBoolean,
  IsOptional,
  IsDateString,
  IsArray,
  IsNumber,
  IsString,
  Matches,
  Min,
  Max,
  IsObject,
} from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

const DAY = /^\d{4}-\d{2}-\d{2}$/;

export class UpdateSettingsDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  locale?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  timezone?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Matches(/^[A-Z]{3}$/, { message: 'currency must be an ISO 4217 code like INR' })
  currency?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  theme?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  analyticsEnabled?: boolean;

  @ApiPropertyOptional({ description: 'Enable or disable Gmail integration' })
  @IsOptional()
  @IsBoolean()
  gmailIntegrationEnabled?: boolean;

  @ApiPropertyOptional({ description: 'Start date for email sync (YYYY-MM-DD)' })
  @IsOptional()
  @IsDateString()
  emailStartDate?: Date;

  @ApiPropertyOptional({ description: 'End date for email sync (YYYY-MM-DD)' })
  @IsOptional()
  @IsDateString()
  emailEndDate?: Date;

  @ApiPropertyOptional({ description: 'List of sender emails to track', type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  trackedSenderEmails?: string[];

  @ApiPropertyOptional({ description: 'Automatically create transactions from emails' })
  @IsOptional()
  @IsBoolean()
  autoCreateTransactions?: boolean;

  @ApiPropertyOptional({ description: 'Send notifications for new transactions from emails' })
  @IsOptional()
  @IsBoolean()
  notifyOnNewTransactions?: boolean;

  @ApiPropertyOptional({ description: 'Parsing preferences' })
  @IsOptional()
  @IsObject()
  parsingPreferences?: {
    minConfidenceScore?: number;
    skipDuplicates?: boolean;
    defaultAccountId?: string;
    categories?: { [senderEmail: string]: string };
  };

  @ApiPropertyOptional({ description: 'Saved monthly income for budget tools' })
  @IsOptional()
  @IsNumber()
  monthlyIncome?: number;

  @ApiPropertyOptional({
    description: 'Saved recurring/fixed monthly expenses for budget tools',
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  fixedExpenses?: string[];

  @ApiPropertyOptional({
    description: 'Transactions page: hide transactions smaller than this amount (0 = show all)',
    minimum: 0,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  hideAmountsBelow?: number;

  @ApiPropertyOptional({
    description: 'Tracking starts here (YYYY-MM-DD): older rows are skipped/refused; null clears',
  })
  @IsOptional()
  @Matches(DAY, { message: 'trackingStartDate must be YYYY-MM-DD' })
  trackingStartDate?: string | null;

  @ApiPropertyOptional({
    description: 'Transactions up to and including this day (YYYY-MM-DD) are locked; null clears',
  })
  @IsOptional()
  @Matches(DAY, { message: 'lockedUntil must be YYYY-MM-DD' })
  lockedUntil?: string | null;
}

export class ParsingPreferencesDto {
  @ApiPropertyOptional({ description: 'Minimum confidence score (0-1)', minimum: 0, maximum: 1 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(1)
  minConfidenceScore?: number;

  @ApiPropertyOptional({ description: 'Skip duplicate transactions' })
  @IsOptional()
  @IsBoolean()
  skipDuplicates?: boolean;

  @ApiPropertyOptional({ description: 'Default account ID for transactions' })
  @IsOptional()
  @IsString()
  defaultAccountId?: string;

  @ApiPropertyOptional({ description: 'Email-to-category mapping' })
  @IsOptional()
  @IsObject()
  categories?: { [senderEmail: string]: string };
}

import {
  IsString,
  IsNumber,
  IsEnum,
  IsDateString,
  IsOptional,
  IsPositive,
  IsUUID,
  Length,
  MaxLength,
  Min,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { InvestmentInstrument } from '@database/entities';

export class CreateInvestmentDto {
  @ApiProperty({ description: 'The account this investment is held in' })
  @IsUUID()
  accountId: string;

  @ApiProperty({ example: 'Apple Inc. Stock' })
  @IsString()
  @MaxLength(120)
  name: string;

  @ApiPropertyOptional({ example: 'AAPL' })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  symbol?: string | null;

  @ApiProperty({ enum: InvestmentInstrument, example: InvestmentInstrument.STOCK })
  @IsEnum(InvestmentInstrument)
  instrument: InvestmentInstrument;

  @ApiPropertyOptional({ example: 10, description: 'Units held. Defaults to 1.' })
  @IsOptional()
  @IsNumber()
  @IsPositive()
  quantity?: number;

  @ApiProperty({ example: 5000 })
  @IsNumber()
  @Min(0)
  investedAmount: number;

  @ApiProperty({ example: 6200 })
  @IsNumber()
  @Min(0)
  currentValue: number;

  @ApiProperty({ example: '2024-01-15' })
  @IsDateString()
  purchaseDate: string;

  @ApiPropertyOptional({ example: '2027-01-15' })
  @IsOptional()
  @IsDateString()
  maturityDate?: string;

  @ApiPropertyOptional({ example: 'Fidelity' })
  @IsOptional()
  @IsString()
  broker?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string | null;

  @ApiPropertyOptional({ example: 'INR', description: "Defaults to the account's currency" })
  @IsOptional()
  @IsString()
  @Length(3, 3)
  currency?: string;
}

export class UpdateInvestmentDto extends PartialType(CreateInvestmentDto) {}

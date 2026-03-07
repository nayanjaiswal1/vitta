import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class RecordTransactionSettlementDto {
  @ApiProperty({ description: 'Participant paying down their balance' })
  @IsString()
  fromParticipantId: string;

  @ApiProperty({ description: 'Participant receiving the settlement payment' })
  @IsString()
  toParticipantId: string;

  @ApiProperty({ description: 'Settlement amount', minimum: 0.01 })
  @IsNumber()
  @Min(0.01)
  amount: number;

  @ApiPropertyOptional({ description: 'Optional settlement note' })
  @IsOptional()
  @IsString()
  note?: string;

  @ApiPropertyOptional({ description: 'Settlement recorded timestamp as ISO string' })
  @IsOptional()
  @IsString()
  recordedAt?: string;
}

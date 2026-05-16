import { IsString, IsNotEmpty, IsUUID, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ValidateAccountMatchDto {
  @ApiProperty({ description: 'Account ID to validate against' })
  @IsUUID()
  @IsNotEmpty()
  accountId: string;

  @ApiProperty({ description: 'Statement processing request ID' })
  @IsUUID()
  @IsNotEmpty()
  importLogId: string;

  @ApiProperty({ description: 'Account number parsed from statement', required: false })
  @IsString()
  @IsOptional()
  parsedAccountNumber?: string;

  @ApiProperty({ description: 'Bank name parsed from statement', required: false })
  @IsString()
  @IsOptional()
  parsedBankName?: string;
}

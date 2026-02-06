import { PartialType } from '@nestjs/swagger';
import { IsOptional, IsNumber } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { CreateSpendingLimitDto } from './create-spending-limit.dto';

export class UpdateSpendingLimitDto extends PartialType(CreateSpendingLimitDto) {
  @ApiPropertyOptional({
    description: 'Version number for optimistic locking',
    example: 1,
  })
  @IsOptional()
  @IsNumber()
  version?: number;
}

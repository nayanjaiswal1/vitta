import { PartialType } from '@nestjs/swagger';
import { IsOptional, IsBoolean } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { CreateAllowanceDto } from './create-allowance.dto';

export class UpdateAllowanceDto extends PartialType(CreateAllowanceDto) {
  @ApiPropertyOptional({
    description: 'Whether the allowance is active',
    example: true,
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

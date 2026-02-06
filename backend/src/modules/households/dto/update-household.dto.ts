import { PartialType } from '@nestjs/mapped-types';
import { IsInt, IsOptional, Min } from 'class-validator';
import { CreateHouseholdDto } from './create-household.dto';

export class UpdateHouseholdDto extends PartialType(CreateHouseholdDto) {
  @IsOptional()
  @IsInt()
  @Min(1)
  version?: number; // For optimistic locking
}

import {
  IsString,
  IsOptional,
  IsEnum,
  IsBoolean,
  IsInt,
  MinLength,
  MaxLength,
  Min,
  Max,
} from 'class-validator';

export class CreateHouseholdDto {
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  name: string;

  @IsOptional()
  @IsString()
  @MaxLength(3)
  currency?: string = 'USD';

  @IsOptional()
  @IsString()
  @MaxLength(50)
  timezone?: string = 'UTC';

  @IsOptional()
  @IsEnum(['all', 'admins_only', 'owner_only'])
  defaultTransactionVisibility?: 'all' | 'admins_only' | 'owner_only' = 'all';

  @IsOptional()
  @IsBoolean()
  allowMemberHiding?: boolean = true;

  @IsOptional()
  @IsInt()
  @Min(2)
  @Max(50)
  maxMembers?: number = 10;
}

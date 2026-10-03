import { IsString, IsOptional, IsBoolean, IsIn, IsEmail, IsNotEmpty } from 'class-validator';
import { LedgerGroupType } from '../../../database/entities/enums';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateGroupDto {
  @ApiProperty({ example: 'Weekend Trip 2025' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiPropertyOptional({
    enum: [LedgerGroupType.GROUP, LedgerGroupType.ONE_TO_ONE],
    description: 'one_to_one creates a ledger with a single person, named after them',
  })
  @IsOptional()
  @IsIn([LedgerGroupType.GROUP, LedgerGroupType.ONE_TO_ONE])
  type?: LedgerGroupType.GROUP | LedgerGroupType.ONE_TO_ONE;

  @ApiPropertyOptional({ description: 'Email of the person (one_to_one only)' })
  @IsOptional()
  @IsEmail()
  contactEmail?: string;

  @ApiPropertyOptional({ example: 'Shared expenses for our weekend trip' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ example: '🏖️' })
  @IsOptional()
  @IsString()
  icon?: string;

  @ApiPropertyOptional({ example: '#3B82F6' })
  @IsOptional()
  @IsString()
  color?: string;

  @ApiPropertyOptional({ example: 'USD' })
  @IsOptional()
  @IsString()
  currency?: string;
}

export class UpdateGroupDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  icon?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  color?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class AddMemberDto {
  @ApiProperty({ example: 'user-uuid' })
  @IsString()
  userId: string;

  @ApiPropertyOptional({ example: 'member' })
  @IsOptional()
  @IsString()
  role?: 'admin' | 'member';
}

import { IsString, IsEmail, IsEnum, IsOptional, MaxLength } from 'class-validator';
import { HouseholdRole } from '../entities/household-membership.entity';

export class CreateInvitationDto {
  @IsEmail()
  email: string;

  @IsEnum(HouseholdRole)
  role: HouseholdRole;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  message?: string;
}

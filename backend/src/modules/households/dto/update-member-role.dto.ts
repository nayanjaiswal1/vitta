import { IsEnum, IsOptional, IsInt, IsArray, Min } from 'class-validator';
import { HouseholdRole, MemberPermissionOverride } from '../entities/household-membership.entity';

export class UpdateMemberRoleDto {
  @IsEnum(HouseholdRole)
  role: HouseholdRole;

  @IsOptional()
  @IsArray()
  customPermissions?: MemberPermissionOverride[];

  @IsOptional()
  @IsInt()
  @Min(1)
  version?: number; // For optimistic locking
}

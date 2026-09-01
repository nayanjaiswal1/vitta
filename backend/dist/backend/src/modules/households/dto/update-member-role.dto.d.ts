import { HouseholdRole, MemberPermissionOverride } from '../entities/household-membership.entity';
export declare class UpdateMemberRoleDto {
    role: HouseholdRole;
    customPermissions?: MemberPermissionOverride[];
    version?: number;
}

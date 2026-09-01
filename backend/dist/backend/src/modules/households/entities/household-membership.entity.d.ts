import { Household } from './household.entity';
import { User } from '@modules/auth/entities/user.entity';
export declare enum HouseholdRole {
    OWNER = "OWNER",
    CO_ADMIN = "CO_ADMIN",
    ADULT_MEMBER = "ADULT_MEMBER",
    DEPENDENT = "DEPENDENT",
    GUEST = "GUEST"
}
export declare enum MembershipStatus {
    ACTIVE = "ACTIVE",
    SUSPENDED = "SUSPENDED",
    LEFT = "LEFT"
}
export interface MemberPermissionOverride {
    permission: string;
    granted: boolean;
    reason?: string;
    grantedBy: string;
    grantedAt: Date;
    expiresAt?: Date;
}
export declare class HouseholdMembership {
    id: string;
    householdId: string;
    household: Household;
    userId: string;
    user: User;
    role: HouseholdRole;
    status: MembershipStatus;
    joinedAt: Date;
    invitedBy: string | null;
    inviter: User | null;
    leftAt: Date | null;
    suspendedAt: Date | null;
    suspendedBy: string | null;
    suspendedReason: string | null;
    guestExpiresAt: Date | null;
    guestAccessScope: {
        accountIds?: string[];
        canViewFullDetails?: boolean;
    } | null;
    customPermissions: MemberPermissionOverride[];
    displayName: string | null;
    avatarColor: string | null;
    version: number;
    updatedAt: Date;
}

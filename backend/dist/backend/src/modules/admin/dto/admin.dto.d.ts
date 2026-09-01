import { UserRole, SubscriptionTier } from '@database/entities';
export declare class UpdateUserRoleDto {
    role: UserRole;
}
export declare class UpdateSubscriptionDto {
    tier: SubscriptionTier;
    featureOverrides?: Record<string, boolean>;
}
export declare class SuspendUserDto {
    suspended: boolean;
    reason?: string;
}
export declare class SystemStatsDto {
    days?: number;
}

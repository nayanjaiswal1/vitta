import { SubscriptionTier } from '@database/entities';
export declare class CreateFeatureFlagDto {
    key: string;
    name: string;
    description?: string;
    category?: string;
    tiers: SubscriptionTier[];
}
export declare class UpdateFeatureFlagDto {
    name?: string;
    description?: string;
    category?: string;
    isActive?: boolean;
    tiers?: SubscriptionTier[];
}
export declare class SetUserOverrideDto {
    featureKey: string;
    isEnabled: boolean;
    reason?: string;
    expiresAt?: Date;
}
export declare class BatchUserOverrideDto {
    overrides: Record<string, boolean>;
    reason?: string;
}

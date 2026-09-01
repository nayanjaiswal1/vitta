import { SubscriptionTier, FeatureFlag, AddonType, TierLimits } from '../config/subscription-config';
export declare class FeatureAccessService {
    canAccessFeature(tier: SubscriptionTier, feature: FeatureFlag): boolean;
    canAccessFeatureWithAddons(tier: SubscriptionTier, feature: FeatureFlag, activeAddons?: AddonType[]): boolean;
    getMinimumTierForFeature(feature: FeatureFlag): SubscriptionTier | null;
    getAccessibleFeatures(tier: SubscriptionTier): FeatureFlag[];
    getBaseLimits(tier: SubscriptionTier): TierLimits;
    getEffectiveLimits(tier: SubscriptionTier, activeAddons?: AddonType[]): TierLimits;
    hasExceededLimit(tier: SubscriptionTier, limitKey: keyof TierLimits, currentUsage: number, activeAddons?: AddonType[]): boolean;
    getRemainingUsage(tier: SubscriptionTier, limitKey: keyof TierLimits, currentUsage: number, activeAddons?: AddonType[]): number | null;
    isTierSufficient(userTier: SubscriptionTier, requiredTier: SubscriptionTier): boolean;
    getNextUpgradeTier(currentTier: SubscriptionTier): SubscriptionTier | null;
    getFeaturesUnlockedByUpgrade(currentTier: SubscriptionTier, targetTier: SubscriptionTier): FeatureFlag[];
    checkAccess(tier: SubscriptionTier, feature: FeatureFlag, activeAddons?: AddonType[]): {
        hasAccess: boolean;
        requiredTier: SubscriptionTier | null;
        canUpgrade: boolean;
        nextTier: SubscriptionTier | null;
    };
    checkMultipleFeatures(tier: SubscriptionTier, features: FeatureFlag[], activeAddons?: AddonType[]): Record<FeatureFlag, boolean>;
    getLimitStatus(tier: SubscriptionTier, usage: Partial<Record<keyof TierLimits, number>>, activeAddons?: AddonType[]): Record<keyof TierLimits, {
        limit: number | null;
        current: number;
        remaining: number | null;
        exceeded: boolean;
        percentage: number | null;
    }>;
    canPerformAction(tier: SubscriptionTier, limitKey: keyof TierLimits, currentUsage: number, activeAddons?: AddonType[]): {
        allowed: boolean;
        reason?: string;
        limit?: number | null;
        current?: number;
        remaining?: number | null;
    };
}

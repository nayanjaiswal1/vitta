import { Repository } from 'typeorm';
import { FeatureFlag, TierFeatureAccess, UserFeatureOverride, User, SubscriptionTier } from '@database/entities';
export declare class DynamicFeatureAccessService {
    private featureFlagRepository;
    private tierAccessRepository;
    private userOverrideRepository;
    private userRepository;
    private readonly logger;
    private featureCache;
    private userOverrideCache;
    private cacheInitialized;
    constructor(featureFlagRepository: Repository<FeatureFlag>, tierAccessRepository: Repository<TierFeatureAccess>, userOverrideRepository: Repository<UserFeatureOverride>, userRepository: Repository<User>);
    private initializeCache;
    refreshCache(): Promise<void>;
    hasFeature(userId: string, featureKey: string): Promise<boolean>;
    hasFeatures(userId: string, featureKeys: string[]): Promise<Record<string, boolean>>;
    getUserFeatures(userId: string): Promise<string[]>;
    private getUserOverride;
    clearUserCache(userId: string): void;
    getAllFeatures(): Promise<FeatureFlag[]>;
    getFeaturesByCategory(category: string): Promise<FeatureFlag[]>;
    getCategories(): Promise<string[]>;
    createFeature(data: {
        key: string;
        name: string;
        description?: string;
        category?: string;
        tiers: SubscriptionTier[];
    }): Promise<FeatureFlag>;
    updateFeature(id: string, data: {
        name?: string;
        description?: string;
        category?: string;
        isActive?: boolean;
        tiers?: SubscriptionTier[];
    }): Promise<FeatureFlag>;
    deleteFeature(id: string): Promise<void>;
    setUserOverride(userId: string, featureKey: string, isEnabled: boolean, grantedBy: string, reason?: string, expiresAt?: Date): Promise<UserFeatureOverride>;
    removeUserOverride(userId: string, featureKey: string): Promise<void>;
    getUserOverrides(userId: string): Promise<UserFeatureOverride[]>;
    batchSetUserOverrides(userId: string, overrides: Record<string, boolean>, grantedBy: string, reason?: string): Promise<void>;
    getFeatureStats(): Promise<{
        totalFeatures: number;
        activeFeatures: number;
        featuresByCategory: Record<string, number>;
        featuresByTier: Record<SubscriptionTier, number>;
    }>;
}

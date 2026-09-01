import { DynamicFeatureAccessService } from '@common/services/dynamic-feature-access.service';
import { CreateFeatureFlagDto, UpdateFeatureFlagDto, SetUserOverrideDto, BatchUserOverrideDto } from './dto/feature-flag.dto';
export declare class FeatureFlagsAdminController {
    private readonly featureService;
    constructor(featureService: DynamicFeatureAccessService);
    getAllFeatures(): Promise<import("@database/entities").FeatureFlag[]>;
    getFeatureStats(): Promise<{
        totalFeatures: number;
        activeFeatures: number;
        featuresByCategory: Record<string, number>;
        featuresByTier: Record<import("@database/entities").SubscriptionTier, number>;
    }>;
    getCategories(): Promise<string[]>;
    getFeaturesByCategory(category: string): Promise<import("@database/entities").FeatureFlag[]>;
    createFeature(createDto: CreateFeatureFlagDto): Promise<import("@database/entities").FeatureFlag>;
    updateFeature(id: string, updateDto: UpdateFeatureFlagDto): Promise<import("@database/entities").FeatureFlag>;
    deleteFeature(id: string): Promise<{
        message: string;
    }>;
    refreshCache(): Promise<{
        message: string;
    }>;
    getUserOverrides(userId: string): Promise<import("@database/entities").UserFeatureOverride[]>;
    getUserFeatures(userId: string): Promise<string[]>;
    setUserOverride(adminId: string, userId: string, overrideDto: SetUserOverrideDto): Promise<import("@database/entities").UserFeatureOverride>;
    batchSetUserOverrides(adminId: string, userId: string, batchDto: BatchUserOverrideDto): Promise<{
        message: string;
    }>;
    removeUserOverride(userId: string, featureKey: string): Promise<{
        message: string;
    }>;
    clearUserCache(userId: string): Promise<{
        message: string;
    }>;
    checkFeatureAccess(userId: string, featureKey: string): Promise<{
        userId: string;
        featureKey: string;
        hasAccess: boolean;
    }>;
    batchCheckFeatureAccess(userId: string, body: {
        featureKeys: string[];
    }): Promise<{
        userId: string;
        results: Record<string, boolean>;
    }>;
}

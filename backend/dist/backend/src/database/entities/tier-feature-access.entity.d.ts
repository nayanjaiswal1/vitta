import { BaseEntity } from '../common/base.entity';
import { SubscriptionTier } from './enums';
import { FeatureFlag } from './feature-flag.entity';
export declare class TierFeatureAccess extends BaseEntity {
    featureFlagId: string;
    featureFlag: FeatureFlag;
    tier: SubscriptionTier;
    isEnabled: boolean;
    restrictions: Record<string, unknown> | null;
}

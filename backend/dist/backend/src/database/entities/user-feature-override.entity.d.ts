import { BaseEntity } from '../common/base.entity';
import { FeatureFlag } from './feature-flag.entity';
import { User } from './user.entity';
export declare class UserFeatureOverride extends BaseEntity {
    userId: string;
    user: User;
    featureFlagId: string;
    featureFlag: FeatureFlag;
    isEnabled: boolean;
    reason: string | null;
    grantedByUserId: string | null;
    grantedByUser: User | null;
    expiresAt: Date | null;
}

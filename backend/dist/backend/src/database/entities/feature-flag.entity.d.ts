import { BaseEntity } from '../common/base.entity';
import { TierFeatureAccess } from './tier-feature-access.entity';
import { UserFeatureOverride } from './user-feature-override.entity';
export declare class FeatureFlag extends BaseEntity {
    key: string;
    name: string;
    description: string | null;
    category: string | null;
    isActive: boolean;
    isSystem: boolean;
    metadata: Record<string, unknown> | null;
    tierAccess: TierFeatureAccess[];
    userOverrides: UserFeatureOverride[];
}

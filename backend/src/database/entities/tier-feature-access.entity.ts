import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  Unique,
} from 'typeorm';
import { BaseEntity } from '../common/base.entity';
import { SubscriptionTier } from './enums';
import { FeatureFlag } from './feature-flag.entity';

@Entity({ name: 'tier_feature_access' })
@Unique('uq_tier_feature_access__feature_flag_id_tier', ['featureFlagId', 'tier'])
@Index(['tier'])
export class TierFeatureAccess extends BaseEntity {
  @Column({ type: 'uuid', name: 'feature_flag_id' })
  featureFlagId!: string;

  @ManyToOne(() => FeatureFlag, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'feature_flag_id' })
  featureFlag!: FeatureFlag;

  @Column({ type: 'enum', enum: SubscriptionTier, enumName: 'subscription_tier' })
  tier!: SubscriptionTier;

  @Column({ type: 'boolean', default: true, name: 'is_enabled' })
  isEnabled!: boolean;

  @Column({ type: 'jsonb', nullable: true })
  restrictions!: Record<string, unknown> | null;
}

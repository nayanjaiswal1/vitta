import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
  Unique,
} from 'typeorm';
import { FeatureFlag } from './feature-flag.entity';
import { SubscriptionTier } from '../../common/config/subscription-config';

/**
 * Tier Feature Access Entity
 * Maps which subscription tiers have access to which features
 */
@Entity('tier_feature_access')
@Unique(['featureFlagId', 'tier'])
@Index(['tier'])
export class TierFeatureAccess {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  featureFlagId: string;

  @ManyToOne(() => FeatureFlag, (flag) => flag.tierAccess, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'featureFlagId' })
  featureFlag: FeatureFlag;

  @Column({
    type: 'enum',
    enum: SubscriptionTier,
  })
  tier: SubscriptionTier;

  @Column({ default: true })
  isEnabled: boolean; // Can temporarily disable for specific tier

  @Column({ type: 'json', nullable: true })
  restrictions: Record<string, unknown>; // Additional restrictions (usage limits, etc.)

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

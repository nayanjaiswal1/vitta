import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  Unique,
} from 'typeorm';
import { BaseEntity } from '../common/base.entity';
import { FeatureFlag } from './feature-flag.entity';
import { User } from './user.entity';

@Entity({ name: 'user_feature_overrides' })
@Unique('uq_user_feature_overrides__user_id_feature_flag_id', ['userId', 'featureFlagId'])
@Index(['userId'])
@Index(['expiresAt'])
export class UserFeatureOverride extends BaseEntity {
  @Column({ type: 'uuid', name: 'user_id' })
  userId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ type: 'uuid', name: 'feature_flag_id' })
  featureFlagId!: string;

  @ManyToOne(() => FeatureFlag, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'feature_flag_id' })
  featureFlag!: FeatureFlag;

  @Column({ type: 'boolean', name: 'is_enabled' })
  isEnabled!: boolean;

  @Column({ type: 'varchar', length: 255, nullable: true })
  reason!: string | null;

  @Column({ type: 'uuid', nullable: true, name: 'granted_by_user_id' })
  grantedByUserId!: string | null;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'granted_by_user_id' })
  grantedByUser!: User | null;

  @Column({ type: 'timestamptz', nullable: true, name: 'expires_at' })
  expiresAt!: Date | null;
}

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
import { User } from './user.entity';

/**
 * User Feature Override Entity
 * Allows super admins to grant/revoke specific features for individual users
 */
@Entity('user_feature_overrides')
@Unique(['userId', 'featureFlagId'])
@Index(['userId'])
export class UserFeatureOverride {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  userId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column({ type: 'uuid' })
  featureFlagId: string;

  @ManyToOne(() => FeatureFlag, (flag) => flag.userOverrides, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'featureFlagId' })
  featureFlag: FeatureFlag;

  @Column()
  isEnabled: boolean; // true = grant access, false = revoke access

  @Column({ nullable: true })
  reason: string; // Why this override was applied

  @Column({ type: 'uuid', nullable: true })
  grantedBy: string; // Admin who applied the override

  @Column({ type: 'timestamp', nullable: true })
  expiresAt: Date; // Optional expiration for temporary access

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

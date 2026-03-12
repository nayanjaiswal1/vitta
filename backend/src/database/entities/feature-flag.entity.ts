import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  Index,
} from 'typeorm';
import { TierFeatureAccess } from './tier-feature-access.entity';
import { UserFeatureOverride } from './user-feature-override.entity';

/**
 * Feature Flag Entity
 * Stores all available feature flags in the system
 */
@Entity('feature_flags')
export class FeatureFlag {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  @Index()
  key: string; // e.g., 'AI_ASSISTANT', 'DASHBOARD'

  @Column()
  name: string; // Human-readable name: e.g., 'AI Assistant'

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ nullable: true })
  category: string; // e.g., 'Automation & AI', 'Reporting', etc.

  @Column({ default: true })
  isActive: boolean; // Global on/off switch

  @Column({ default: false })
  isSystem: boolean; // System flags cannot be deleted

  @Column({ type: 'json', nullable: true })
  metadata: Record<string, unknown>; // Additional configuration

  @OneToMany(() => TierFeatureAccess, (access) => access.featureFlag, {
    cascade: true,
  })
  tierAccess: TierFeatureAccess[];

  @OneToMany(() => UserFeatureOverride, (override) => override.featureFlag, {
    cascade: true,
  })
  userOverrides: UserFeatureOverride[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

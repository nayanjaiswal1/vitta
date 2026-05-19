import { Column, Entity, Index, OneToMany } from 'typeorm';
import { BaseEntity } from '../common/base.entity';
import { TierFeatureAccess } from './tier-feature-access.entity';
import { UserFeatureOverride } from './user-feature-override.entity';

@Entity({ name: 'feature_flags' })
@Index(['key'], { unique: true })
@Index(['category'])
export class FeatureFlag extends BaseEntity {
  @Column({ type: 'varchar', length: 80 })
  key!: string;

  @Column({ type: 'varchar', length: 120 })
  name!: string;

  @Column({ type: 'text', nullable: true })
  description!: string | null;

  @Column({ type: 'varchar', length: 60, nullable: true })
  category!: string | null;

  @Column({ type: 'boolean', default: true, name: 'is_active' })
  isActive!: boolean;

  @Column({ type: 'boolean', default: false, name: 'is_system' })
  isSystem!: boolean;

  @Column({ type: 'jsonb', nullable: true })
  metadata!: Record<string, unknown> | null;

  @OneToMany(() => TierFeatureAccess, (a) => a.featureFlag)
  tierAccess!: TierFeatureAccess[];

  @OneToMany(() => UserFeatureOverride, (o) => o.featureFlag)
  userOverrides!: UserFeatureOverride[];
}

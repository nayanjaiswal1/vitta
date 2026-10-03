import { Column, Entity, JoinColumn, OneToOne } from 'typeorm';
import { BaseEntity } from '../common/base.entity';
import { User } from './user.entity';

@Entity({ name: 'user_settings' })
export class UserSetting extends BaseEntity {
  @Column({ type: 'uuid', name: 'user_id', unique: true })
  userId!: string;

  @OneToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ type: 'varchar', length: 10, default: 'en' })
  locale!: string;

  @Column({ type: 'varchar', length: 60, default: 'UTC' })
  timezone!: string;

  /** NULL until chosen; the app detects it from the browser on first load. */
  @Column({ type: 'varchar', length: 3, nullable: true })
  currency!: string | null;

  @Column({ type: 'varchar', length: 20, default: 'system' })
  theme!: string;

  @Column({ type: 'boolean', default: true, name: 'analytics_enabled' })
  analyticsEnabled!: boolean;

  @Column({ type: 'jsonb', default: () => "'{}'::jsonb" })
  preferences!: Record<string, unknown>;
}

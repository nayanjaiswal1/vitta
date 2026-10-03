import { Column, Entity, JoinColumn, OneToOne } from 'typeorm';
import { BaseEntity } from '../common/base.entity';
import { User } from './user.entity';

@Entity({ name: 'user_dashboard_preferences' })
export class UserDashboardPreference extends BaseEntity {
  @Column({ type: 'uuid', name: 'user_id', unique: true })
  userId!: string;

  @OneToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({
    type: 'jsonb',
    default: () => "'[]'::jsonb",
    comment: 'Ordered array of widget config objects',
  })
  widgets!: Array<{
    id: string;
    type: string;
    position: number;
    size: 'small' | 'medium' | 'large' | 'full-width';
    visible: boolean;
    config?: Record<string, unknown>;
  }>;
}

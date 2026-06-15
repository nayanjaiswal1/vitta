import { Column, Entity, Index, JoinColumn, ManyToOne, Unique } from 'typeorm';
import { BaseEntity } from '../common/base.entity';
import { NotificationKind } from './enums';
import { User } from './user.entity';

@Entity({ name: 'notification_preferences' })
@Unique(['userId', 'kind'])
export class NotificationPreference extends BaseEntity {
  @Column({ type: 'uuid', name: 'user_id' })
  userId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({
    type: 'enum',
    enum: NotificationKind,
    enumName: 'notification_kind',
  })
  kind!: NotificationKind;

  @Column({ type: 'boolean', default: true, name: 'in_app' })
  inApp!: boolean;

  @Column({ type: 'boolean', default: true })
  email!: boolean;

  @Column({ type: 'boolean', default: false })
  push!: boolean;
}

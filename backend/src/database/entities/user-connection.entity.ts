import {
  Check,
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  Unique,
} from 'typeorm';
import { BaseEntity } from '../common/base.entity';
import { ConnectionStatus } from './enums';
import { User } from './user.entity';

@Entity({ name: 'user_connections' })
@Unique('uq_user_connections__user_pair', ['userIdLow', 'userIdHigh'])
@Index(['userIdLow', 'status'])
@Index(['userIdHigh', 'status'])
@Check(`"user_id_low" < "user_id_high"`)
export class UserConnection extends BaseEntity {
  @Column({ type: 'uuid', name: 'user_id_low' })
  userIdLow!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id_low' })
  userLow!: User;

  @Column({ type: 'uuid', name: 'user_id_high' })
  userIdHigh!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id_high' })
  userHigh!: User;

  @Column({ type: 'uuid', name: 'initiated_by_user_id' })
  initiatedByUserId!: string;

  @Column({
    type: 'enum',
    enum: ConnectionStatus,
    default: ConnectionStatus.PENDING,
    enumName: 'connection_status',
  })
  status!: ConnectionStatus;

  @Column({ type: 'text', nullable: true })
  message!: string | null;

  @Column({ type: 'timestamptz', nullable: true, name: 'accepted_at' })
  acceptedAt!: Date | null;

  @Column({ type: 'timestamptz', nullable: true, name: 'blocked_at' })
  blockedAt!: Date | null;
}

import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
} from 'typeorm';
import { BaseEntity } from '../common/base.entity';
import { hashedTokenTransformer } from '../common/transformers';
import { InvitationKind, InvitationStatus } from './enums';
import { User } from './user.entity';

@Entity({ name: 'invitations' })
@Index(['email', 'kind', 'status'])
@Index(['invitedByUserId', 'status'])
@Index(['tokenHash'], { unique: true })
@Index(['targetId'])
export class Invitation extends BaseEntity {
  @Column({ type: 'uuid', name: 'invited_by_user_id' })
  invitedByUserId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'invited_by_user_id' })
  invitedByUser!: User;

  @Column({ type: 'citext' })
  email!: string;

  @Column({ type: 'varchar', length: 32, nullable: true })
  phone!: string | null;

  @Column({ type: 'varchar', length: 120, nullable: true, name: 'invited_name' })
  invitedName!: string | null;

  @Column({
    type: 'enum',
    enum: InvitationStatus,
    default: InvitationStatus.PENDING,
    enumName: 'invitation_status',
  })
  status!: InvitationStatus;

  @Column({ type: 'enum', enum: InvitationKind, enumName: 'invitation_kind' })
  kind!: InvitationKind;

  @Column({ type: 'uuid', nullable: true, name: 'target_id' })
  targetId!: string | null;

  @Column({
    type: 'varchar',
    length: 64,
    name: 'token_hash',
    transformer: hashedTokenTransformer,
  })
  tokenHash!: string;

  @Column({ type: 'timestamptz', name: 'expires_at' })
  expiresAt!: Date;

  @Column({ type: 'timestamptz', nullable: true, name: 'accepted_at' })
  acceptedAt!: Date | null;

  @Column({ type: 'uuid', nullable: true, name: 'accepted_by_user_id' })
  acceptedByUserId!: string | null;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'accepted_by_user_id' })
  acceptedByUser!: User | null;

  @Column({ type: 'text', nullable: true })
  message!: string | null;

  @Column({ type: 'jsonb', nullable: true })
  metadata!: Record<string, unknown> | null;
}

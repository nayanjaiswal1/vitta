import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
  Unique,
} from 'typeorm';
import { Household } from './household.entity';
import { User } from '@modules/auth/entities/user.entity';
import { HouseholdRole } from './household-membership.entity';

export enum InvitationStatus {
  PENDING = 'PENDING',
  ACCEPTED = 'ACCEPTED',
  REVOKED = 'REVOKED',
  EXPIRED = 'EXPIRED',
}

@Entity('household_invitations')
@Unique(['token'])
@Index(['householdId', 'email', 'status'])
@Index(['expiresAt'])
@Index(['status'])
export class HouseholdInvitation {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  householdId: string;

  @ManyToOne(() => Household, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'householdId' })
  household: Household;

  @Column({ type: 'uuid' })
  invitedBy: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'invitedBy' })
  inviter: User;

  // Recipient
  @Column({ type: 'varchar', length: 255 })
  email: string;

  @Column({ type: 'uuid', nullable: true })
  recipientId: string | null;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'recipientId' })
  recipient: User | null;

  // Role
  @Column({ type: 'enum', enum: HouseholdRole })
  role: HouseholdRole;

  @Column({ type: 'text', nullable: true })
  message: string | null;

  // Token
  @Column({ type: 'varchar', length: 64 })
  token: string;

  // Status
  @Column({ type: 'enum', enum: InvitationStatus, default: 'PENDING' })
  status: InvitationStatus;

  @Column({ type: 'timestamp', nullable: true })
  acceptedAt: Date | null;

  @Column({ type: 'timestamp', nullable: true })
  revokedAt: Date | null;

  @Column({ type: 'uuid', nullable: true })
  revokedBy: string | null;

  // Expiry
  @Column({ type: 'timestamp' })
  expiresAt: Date;

  @CreateDateColumn()
  createdAt: Date;
}

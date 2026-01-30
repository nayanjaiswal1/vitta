import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
  Unique,
  Check,
} from 'typeorm';
import { Household } from './household.entity';
import { User } from '@modules/auth/entities/user.entity';

export enum HouseholdRole {
  OWNER = 'OWNER',
  CO_ADMIN = 'CO_ADMIN',
  ADULT_MEMBER = 'ADULT_MEMBER',
  DEPENDENT = 'DEPENDENT',
  GUEST = 'GUEST',
}

export enum MembershipStatus {
  ACTIVE = 'ACTIVE',
  SUSPENDED = 'SUSPENDED',
  LEFT = 'LEFT',
}

export interface MemberPermissionOverride {
  permission: string;
  granted: boolean;
  reason?: string;
  grantedBy: string;
  grantedAt: Date;
  expiresAt?: Date;
}

@Entity('household_memberships')
@Unique(['householdId', 'userId'])
@Index(['householdId', 'status'])
@Index(['userId', 'status'])
@Index(['role'])
@Check(`NOT ("role" = 'GUEST' AND "guestExpiresAt" IS NULL)`) // Guests must have expiry
export class HouseholdMembership {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  householdId: string;

  @ManyToOne(() => Household, (household) => household.memberships, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'householdId' })
  household: Household;

  @Column({ type: 'uuid' })
  userId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  // Role & Status
  @Column({ type: 'enum', enum: HouseholdRole })
  role: HouseholdRole;

  @Column({ type: 'enum', enum: MembershipStatus, default: 'ACTIVE' })
  status: MembershipStatus;

  // Timestamps
  @CreateDateColumn()
  joinedAt: Date;

  @Column({ type: 'uuid', nullable: true })
  invitedBy: string | null;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'invitedBy' })
  inviter: User | null;

  @Column({ type: 'timestamp', nullable: true })
  leftAt: Date | null;

  @Column({ type: 'timestamp', nullable: true })
  suspendedAt: Date | null;

  @Column({ type: 'uuid', nullable: true })
  suspendedBy: string | null;

  @Column({ type: 'text', nullable: true })
  suspendedReason: string | null;

  // Guest-specific
  @Column({ type: 'timestamp', nullable: true })
  guestExpiresAt: Date | null;

  @Column({ type: 'jsonb', nullable: true })
  guestAccessScope: {
    accountIds?: string[];
    canViewFullDetails?: boolean;
  } | null;

  // Permissions
  @Column({ type: 'jsonb', default: [] })
  customPermissions: MemberPermissionOverride[];

  // Display
  @Column({ length: 100, nullable: true })
  displayName: string | null;

  @Column({ length: 7, nullable: true })
  avatarColor: string | null;

  // Version for optimistic locking
  @Column({ type: 'int', default: 1 })
  version: number;

  @UpdateDateColumn()
  updatedAt: Date;
}

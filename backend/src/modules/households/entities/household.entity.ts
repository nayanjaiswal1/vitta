import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  Index,
  OneToMany,
  ManyToOne,
  JoinColumn,
  Check,
} from 'typeorm';
import { User } from '@modules/auth/entities/user.entity';
import { HouseholdMembership } from './household-membership.entity';
import { HouseholdAccount } from './household-account.entity';

@Entity('households')
@Index(['createdBy'])
@Index(['deletedAt'])
@Check(`"maxMembers" > 0 AND "maxMembers" <= 50`)
export class Household {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 100 })
  name: string;

  @Column({ type: 'uuid' })
  createdBy: string;

  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'createdBy' })
  owner: User;

  @Column({ length: 3, default: 'USD' })
  currency: string;

  @Column({ length: 50, default: 'UTC' })
  timezone: string;

  // Privacy defaults
  @Column({
    type: 'enum',
    enum: ['all', 'admins_only', 'owner_only'],
    default: 'all',
  })
  defaultTransactionVisibility: 'all' | 'admins_only' | 'owner_only';

  @Column({ type: 'boolean', default: true })
  allowMemberHiding: boolean;

  // Limits
  @Column({ type: 'int', default: 10 })
  maxMembers: number;

  // Metadata
  @Column({ type: 'jsonb', default: {} })
  metadata: Record<string, unknown>;

  // Version for optimistic locking
  @Column({ type: 'int', default: 1 })
  version: number;

  // Timestamps
  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @DeleteDateColumn()
  deletedAt: Date | null;

  // Relations
  @OneToMany(() => HouseholdMembership, (membership) => membership.household)
  memberships: HouseholdMembership[];

  @OneToMany(() => HouseholdAccount, (account) => account.household)
  accounts: HouseholdAccount[];
}

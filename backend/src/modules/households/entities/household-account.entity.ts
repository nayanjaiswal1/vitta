import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  DeleteDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
  Unique,
} from 'typeorm';
import { Household } from './household.entity';
import { Account } from '@modules/accounts/entities/account.entity';
import { User } from '@modules/auth/entities/user.entity';

export enum AccountSharingType {
  FULLY_SHARED = 'FULLY_SHARED',
  PERSONAL = 'PERSONAL',
  RESTRICTED = 'RESTRICTED',
}

@Entity('household_accounts')
@Unique(['householdId', 'accountId'])
@Index(['householdId'])
@Index(['accountId'])
@Index('idx_household_accounts_visible_to', { synchronize: false }) // GIN index, created in migration
@Index('idx_household_accounts_hidden_from', { synchronize: false })
export class HouseholdAccount {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  householdId: string;

  @ManyToOne(() => Household, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'householdId' })
  household: Household;

  @Column({ type: 'uuid' })
  accountId: string;

  @ManyToOne(() => Account, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'accountId' })
  account: Account;

  // Sharing
  @Column({ type: 'enum', enum: AccountSharingType })
  sharingType: AccountSharingType;

  @Column({ type: 'uuid', nullable: true })
  ownedBy: string | null;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'ownedBy' })
  owner: User | null;

  // Visibility (PostgreSQL array columns)
  @Column({ type: 'uuid', array: true, default: [] })
  visibleTo: string[];

  @Column({ type: 'uuid', array: true, default: [] })
  hiddenFrom: string[];

  // Display
  @Column({ length: 100, nullable: true })
  displayNameOverride: string | null;

  @Column({ type: 'boolean', default: true })
  includeInHouseholdTotals: boolean;

  // Metadata
  @Column({ type: 'uuid' })
  addedBy: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'addedBy' })
  addedByUser: User;

  @CreateDateColumn()
  addedAt: Date;

  @DeleteDateColumn()
  removedAt: Date | null;
}

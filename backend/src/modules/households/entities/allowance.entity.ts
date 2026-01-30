import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
  Check,
} from 'typeorm';
import { Household } from './household.entity';
import { User } from '@modules/auth/entities/user.entity';
import { Account } from '@modules/accounts/entities/account.entity';

export enum AllowanceFrequency {
  DAILY = 'DAILY',
  WEEKLY = 'WEEKLY',
  BIWEEKLY = 'BIWEEKLY',
  MONTHLY = 'MONTHLY',
}

@Entity('allowances')
@Index(['householdId', 'isActive'])
@Index(['nextPaymentDate'])
@Check(`"amount" > 0`)
export class Allowance {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  householdId: string;

  @ManyToOne(() => Household, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'householdId' })
  household: Household;

  @Column({ type: 'uuid' })
  memberId: string; // Recipient

  @ManyToOne(() => User)
  @JoinColumn({ name: 'memberId' })
  member: User;

  // Amount
  @Column({ type: 'decimal', precision: 15, scale: 2 })
  amount: number;

  @Column({ type: 'enum', enum: AllowanceFrequency })
  frequency: AllowanceFrequency;

  // Schedule
  @Column({ type: 'timestamp' })
  nextPaymentDate: Date;

  @Column({ type: 'timestamp', nullable: true })
  lastPaymentDate: Date | null;

  // Status
  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @Column({ type: 'timestamp' })
  startDate: Date;

  @Column({ type: 'timestamp', nullable: true })
  endDate: Date | null;

  // Payout
  @Column({ type: 'uuid', nullable: true })
  payoutAccountId: string | null;

  @ManyToOne(() => Account, { nullable: true })
  @JoinColumn({ name: 'payoutAccountId' })
  payoutAccount: Account | null;

  @Column({ type: 'boolean', default: true })
  autoCreate: boolean;

  // Metadata
  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ type: 'uuid' })
  createdBy: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'createdBy' })
  creator: User;

  @CreateDateColumn()
  createdAt: Date;
}

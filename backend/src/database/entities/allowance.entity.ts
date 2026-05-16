import {
  Check,
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
} from 'typeorm';
import { SoftDeletableEntity } from '../common/base.entity';
import { MoneyColumn } from '../common/money';
import { Account } from './account.entity';
import { AllowanceFrequency } from './enums';
import { Household } from './household.entity';
import { User } from './user.entity';

@Entity({ name: 'allowances' })
@Index(['householdId', 'isActive'])
@Index(['memberUserId', 'isActive'])
@Index(['nextPaymentDate'])
@Check(`"amount" > 0`)
export class Allowance extends SoftDeletableEntity {
  @Column({ type: 'uuid', name: 'household_id' })
  householdId!: string;

  @ManyToOne(() => Household, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'household_id' })
  household!: Household;

  @Column({ type: 'uuid', name: 'member_user_id' })
  memberUserId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'member_user_id' })
  memberUser!: User;

  @MoneyColumn()
  amount!: number;

  @Column({ type: 'char', length: 3, default: 'USD' })
  currency!: string;

  @Column({ type: 'enum', enum: AllowanceFrequency, enumName: 'allowance_frequency' })
  frequency!: AllowanceFrequency;

  @Column({ type: 'timestamptz', name: 'next_payment_date' })
  nextPaymentDate!: Date;

  @Column({ type: 'timestamptz', nullable: true, name: 'last_payment_date' })
  lastPaymentDate!: Date | null;

  @Column({ type: 'boolean', default: true, name: 'is_active' })
  isActive!: boolean;

  @Column({ type: 'timestamptz', name: 'start_date' })
  startDate!: Date;

  @Column({ type: 'timestamptz', nullable: true, name: 'end_date' })
  endDate!: Date | null;

  @Column({ type: 'uuid', nullable: true, name: 'payout_account_id' })
  payoutAccountId!: string | null;

  @ManyToOne(() => Account, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'payout_account_id' })
  payoutAccount!: Account | null;

  @Column({ type: 'boolean', default: true, name: 'auto_create' })
  autoCreate!: boolean;

  @Column({ type: 'text', nullable: true })
  description!: string | null;

  @Column({ type: 'uuid', name: 'created_by_user_id' })
  createdByUserId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'created_by_user_id' })
  createdByUser!: User;
}

import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
  Check,
} from 'typeorm';
import { Household } from './household.entity';
import { User } from '@modules/auth/entities/user.entity';
import { Category } from '@modules/categories/entities/category.entity';
import { Account } from '@modules/accounts/entities/account.entity';

export enum LimitPeriod {
  DAILY = 'DAILY',
  WEEKLY = 'WEEKLY',
  MONTHLY = 'MONTHLY',
  CUSTOM = 'CUSTOM',
}

export enum LimitType {
  HARD = 'HARD',
  SOFT = 'SOFT',
  ALERT_ONLY = 'ALERT_ONLY',
}

@Entity('spending_limits')
@Index(['householdId', 'memberId', 'period', 'isActive'])
@Index(['householdId', 'isActive'])
@Check(`"amount" > 0`)
@Check(`("period" = 'CUSTOM' AND "startDate" IS NOT NULL AND "endDate" IS NOT NULL) OR "period" != 'CUSTOM'`)
export class SpendingLimit {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  householdId: string;

  @ManyToOne(() => Household, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'householdId' })
  household: Household;

  @Column({ type: 'uuid', nullable: true })
  memberId: string | null; // null = household-wide

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'memberId' })
  member: User | null;

  // Scope
  @Column({ type: 'uuid', nullable: true })
  categoryId: string | null;

  @ManyToOne(() => Category, { nullable: true })
  @JoinColumn({ name: 'categoryId' })
  category: Category | null;

  @Column({ type: 'uuid', nullable: true })
  accountId: string | null;

  @ManyToOne(() => Account, { nullable: true })
  @JoinColumn({ name: 'accountId' })
  account: Account | null;

  // Limit
  @Column({ type: 'decimal', precision: 15, scale: 2 })
  amount: number;

  @Column({ type: 'enum', enum: LimitPeriod })
  period: LimitPeriod;

  @Column({ type: 'int', nullable: true })
  resetDay: number | null; // 1-31 for monthly, 1-7 for weekly

  // Enforcement
  @Column({ type: 'enum', enum: LimitType })
  type: LimitType;

  @Column({ type: 'int', array: true, default: [50, 80, 100] })
  notifyAt: number[];

  // Status
  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @Column({ type: 'timestamp' })
  startDate: Date;

  @Column({ type: 'timestamp', nullable: true })
  endDate: Date | null;

  // Audit
  @Column({ type: 'uuid' })
  createdBy: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'createdBy' })
  creator: User;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  // Version for optimistic locking
  @Column({ type: 'int', default: 1 })
  version: number;
}

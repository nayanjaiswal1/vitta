import {
  Check,
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
} from 'typeorm';
import { VersionedSoftDeletableEntity } from '../common/base.entity';
import { MoneyColumn } from '../common/money';
import { Account } from './account.entity';
import { Category } from './category.entity';
import { SpendingLimitKind, SpendingLimitPeriod } from './enums';
import { Household } from './household.entity';
import { User } from './user.entity';

@Entity({ name: 'spending_limits' })
@Index(['householdId', 'isActive'])
@Index(['memberUserId', 'isActive'])
@Check(`"amount" > 0`)
@Check(
  `("period" <> 'custom') OR ("period" = 'custom' AND "start_date" IS NOT NULL AND "end_date" IS NOT NULL)`,
)
export class SpendingLimit extends VersionedSoftDeletableEntity {
  @Column({ type: 'uuid', name: 'household_id' })
  householdId!: string;

  @ManyToOne(() => Household, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'household_id' })
  household!: Household;

  @MoneyColumn()
  amount!: number;

  @Column({ type: 'char', length: 3, default: 'USD' })
  currency!: string;

  @Column({ type: 'enum', enum: SpendingLimitPeriod, enumName: 'spending_limit_period' })
  period!: SpendingLimitPeriod;

  @Column({
    type: 'enum',
    enum: SpendingLimitKind,
    default: SpendingLimitKind.SOFT,
    enumName: 'spending_limit_kind',
  })
  kind!: SpendingLimitKind;

  @Column({ type: 'smallint', nullable: true, name: 'reset_day' })
  resetDay!: number | null;

  @Column({
    type: 'smallint',
    array: true,
    default: () => "'{50,80,100}'::smallint[]",
    name: 'notify_at_percents',
  })
  notifyAtPercents!: number[];

  @Column({ type: 'uuid', name: 'created_by_user_id' })
  createdByUserId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'created_by_user_id' })
  createdByUser!: User;

  @Column({ type: 'uuid', nullable: true, name: 'category_id' })
  categoryId!: string | null;

  @ManyToOne(() => Category, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'category_id' })
  category!: Category | null;

  @Column({ type: 'uuid', nullable: true, name: 'account_id' })
  accountId!: string | null;

  @ManyToOne(() => Account, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'account_id' })
  account!: Account | null;

  @Column({ type: 'uuid', nullable: true, name: 'member_user_id' })
  memberUserId!: string | null;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'member_user_id' })
  memberUser!: User | null;

  @Column({ type: 'timestamptz', name: 'start_date' })
  startDate!: Date;

  @Column({ type: 'timestamptz', nullable: true, name: 'end_date' })
  endDate!: Date | null;

  @Column({ type: 'boolean', default: true, name: 'is_active' })
  isActive!: boolean;
}

import { Check, Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { SoftDeletableEntity } from '../common/base.entity';
import { MoneyColumn } from '../common/money';
import { Account } from './account.entity';
import { Category } from './category.entity';
import { BudgetScope, RecurrencePeriod } from './enums';
import { LedgerGroup } from './ledger-group.entity';
import { Tag } from './tag.entity';
import { User } from './user.entity';

@Entity({ name: 'budgets' })
@Index(['userId', 'isActive', 'startDate'])
@Index(['userId', 'idempotencyKey'], { unique: true, where: '"idempotency_key" IS NOT NULL' })
@Check(`"amount" >= 0`)
@Check(`"alert_threshold_percent" BETWEEN 0 AND 200`)
@Check(`"end_date" IS NULL OR "end_date" >= "start_date"`)
@Check(
  `("scope" = 'category' AND "category_id" IS NOT NULL) OR
   ("scope" = 'tag' AND "tag_id" IS NOT NULL) OR
   ("scope" = 'account' AND "account_id" IS NOT NULL) OR
   ("scope" = 'group' AND "ledger_group_id" IS NOT NULL) OR
   ("scope" = 'overall' AND "category_id" IS NULL AND "tag_id" IS NULL AND "account_id" IS NULL AND "ledger_group_id" IS NULL)`,
)
export class Budget extends SoftDeletableEntity {
  @Column({ type: 'uuid', name: 'user_id' })
  userId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ type: 'varchar', length: 120 })
  name!: string;

  @MoneyColumn()
  amount!: number;

  @Column({ type: 'char', length: 3, default: 'USD' })
  currency!: string;

  @Column({ type: 'enum', enum: RecurrencePeriod, enumName: 'recurrence_period' })
  period!: RecurrencePeriod;

  @Column({ type: 'enum', enum: BudgetScope, enumName: 'budget_scope' })
  scope!: BudgetScope;

  @Column({ type: 'date', name: 'start_date' })
  startDate!: Date;

  @Column({ type: 'date', nullable: true, name: 'end_date' })
  endDate!: Date | null;

  @Column({ type: 'uuid', nullable: true, name: 'category_id' })
  categoryId!: string | null;

  @ManyToOne(() => Category, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'category_id' })
  category!: Category | null;

  @Column({ type: 'uuid', nullable: true, name: 'tag_id' })
  tagId!: string | null;

  @ManyToOne(() => Tag, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'tag_id' })
  tag!: Tag | null;

  @Column({ type: 'uuid', nullable: true, name: 'account_id' })
  accountId!: string | null;

  @ManyToOne(() => Account, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'account_id' })
  account!: Account | null;

  @Column({ type: 'uuid', nullable: true, name: 'ledger_group_id' })
  ledgerGroupId!: string | null;

  @ManyToOne(() => LedgerGroup, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'ledger_group_id' })
  ledgerGroup!: LedgerGroup | null;

  @Column({ type: 'boolean', default: true, name: 'is_active' })
  isActive!: boolean;

  @Column({ type: 'boolean', default: false, name: 'alert_enabled' })
  alertEnabled!: boolean;

  @Column({ type: 'smallint', default: 80, name: 'alert_threshold_percent' })
  alertThresholdPercent!: number;

  @Column({ type: 'boolean', default: false, name: 'ai_generated' })
  aiGenerated!: boolean;

  @Column({ type: 'boolean', default: true, name: 'auto_rollover' })
  autoRollover!: boolean;

  @Column({ type: 'text', nullable: true })
  notes!: string | null;

  @Column({ type: 'varchar', length: 120, nullable: true, name: 'idempotency_key' })
  idempotencyKey!: string | null;
}

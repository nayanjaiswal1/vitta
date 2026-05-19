import { Check, Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { SoftDeletableEntity } from '../common/base.entity';
import { MoneyColumn } from '../common/money';
import { numericTransformer } from '../common/transformers';
import { Account } from './account.entity';
import { Category } from './category.entity';
import { ReminderKind, ReminderStatus } from './enums';
import { RecurrenceRule } from './recurrence-rule.entity';
import { User } from './user.entity';

@Entity({ name: 'reminders' })
@Index(['userId', 'status', 'dueDate'])
@Check(`"notify_days_before" >= 0 AND "notify_days_before" <= 365`)
@Check(`"amount" IS NULL OR "amount" >= 0`)
export class Reminder extends SoftDeletableEntity {
  @Column({ type: 'uuid', name: 'user_id' })
  userId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ type: 'varchar', length: 255 })
  title!: string;

  @Column({ type: 'text', nullable: true })
  description!: string | null;

  @Column({ type: 'enum', enum: ReminderKind, enumName: 'reminder_kind' })
  kind!: ReminderKind;

  @Column({ type: 'date', name: 'due_date' })
  dueDate!: Date;

  @Column({ type: 'uuid', nullable: true, name: 'recurrence_rule_id' })
  recurrenceRuleId!: string | null;

  @ManyToOne(() => RecurrenceRule, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'recurrence_rule_id' })
  recurrenceRule!: RecurrenceRule | null;

  @Column({
    type: 'numeric',
    precision: 19,
    scale: 4,
    nullable: true,
    transformer: numericTransformer,
  })
  amount!: number | null;

  @Column({ type: 'char', length: 3, default: 'USD' })
  currency!: string;

  @Column({
    type: 'enum',
    enum: ReminderStatus,
    default: ReminderStatus.ACTIVE,
    enumName: 'reminder_status',
  })
  status!: ReminderStatus;

  @Column({ type: 'boolean', default: true, name: 'notification_enabled' })
  notificationEnabled!: boolean;

  @Column({ type: 'smallint', default: 1, name: 'notify_days_before' })
  notifyDaysBefore!: number;

  @Column({ type: 'uuid', nullable: true, name: 'category_id' })
  categoryId!: string | null;

  @ManyToOne(() => Category, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'category_id' })
  category!: Category | null;

  @Column({ type: 'uuid', nullable: true, name: 'account_id' })
  accountId!: string | null;

  @ManyToOne(() => Account, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'account_id' })
  account!: Account | null;

  @Column({ type: 'uuid', nullable: true, name: 'ledger_entry_id' })
  ledgerEntryId!: string | null;

  @Column({ type: 'timestamptz', nullable: true, name: 'last_notified_at' })
  lastNotifiedAt!: Date | null;
}

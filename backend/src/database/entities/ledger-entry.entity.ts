import { Check, Column, Entity, Index, JoinColumn, ManyToOne, OneToMany } from 'typeorm';
import { SoftDeletableEntity } from '../common/base.entity';
import { MoneyColumn } from '../common/money';
import { Category } from './category.entity';
import { LedgerEntryKind, LedgerSplitType } from './enums';
import { LedgerEntrySplit } from './ledger-entry-split.entity';
import { LedgerEntryAttachment } from './ledger-entry-attachment.entity';
import { LedgerGroup } from './ledger-group.entity';
import { LedgerGroupMember } from './ledger-group-member.entity';
import { RecurrenceRule } from './recurrence-rule.entity';
import { Transaction } from './transaction.entity';
import { User } from './user.entity';

@Entity({ name: 'ledger_entries' })
@Index(['groupId', 'date'])
@Index(['paidByMemberId', 'date'])
@Index('ix_ledger_entries__active', ['groupId', 'date'], {
  where: '"deleted_at" IS NULL',
})
@Index('uq_ledger_entries__splitwise_id_paid_by', ['splitwiseId', 'paidByMemberId'], {
  unique: true,
  where: '"splitwise_id" IS NOT NULL',
})
@Check(`"amount" > 0`)
@Check(`"currency" = upper("currency") AND length("currency") = 3`)
export class LedgerEntry extends SoftDeletableEntity {
  @Column({ type: 'uuid', name: 'group_id' })
  groupId!: string;

  @ManyToOne(() => LedgerGroup, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'group_id' })
  group!: LedgerGroup;

  @Column({ type: 'enum', enum: LedgerEntryKind, enumName: 'ledger_entry_kind' })
  kind!: LedgerEntryKind;

  @Column({ type: 'varchar', length: 500 })
  description!: string;

  @MoneyColumn()
  amount!: number;

  @Column({ type: 'char', length: 3, default: 'USD' })
  currency!: string;

  @Column({ type: 'date' })
  date!: Date;

  @Column({ type: 'uuid', name: 'paid_by_member_id' })
  paidByMemberId!: string;

  @ManyToOne(() => LedgerGroupMember, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'paid_by_member_id' })
  paidByMember!: LedgerGroupMember;

  @Column({ type: 'enum', enum: LedgerSplitType, enumName: 'ledger_split_type' })
  splitType!: LedgerSplitType;

  @Column({ type: 'uuid', nullable: true, name: 'category_id' })
  categoryId!: string | null;

  @ManyToOne(() => Category, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'category_id' })
  category!: Category | null;

  @Column({ type: 'text', nullable: true })
  notes!: string | null;

  @Column({ type: 'uuid', nullable: true, name: 'recurrence_rule_id' })
  recurrenceRuleId!: string | null;

  @ManyToOne(() => RecurrenceRule, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'recurrence_rule_id' })
  recurrenceRule!: RecurrenceRule | null;

  @Column({ type: 'uuid', nullable: true, name: 'settlement_for_entry_id' })
  settlementForEntryId!: string | null;

  @ManyToOne(() => LedgerEntry, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'settlement_for_entry_id' })
  settlementForEntry!: LedgerEntry | null;

  @Column({ type: 'uuid', nullable: true, name: 'transaction_id' })
  transactionId!: string | null;

  @ManyToOne(() => Transaction, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'transaction_id' })
  transaction!: Transaction | null;

  @Column({ type: 'uuid', name: 'created_by_user_id' })
  createdByUserId!: string;

  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'created_by_user_id' })
  createdByUser!: User;

  @Column({ type: 'uuid', nullable: true, name: 'updated_by_user_id' })
  updatedByUserId!: string | null;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'updated_by_user_id' })
  updatedByUser!: User | null;

  /**
   * Splitwise expense id when pulled from Splitwise. Unique together with paidByMemberId
   * (not on its own): a Splitwise expense with more than one payer is split into one
   * LedgerEntry per payer, each carrying the same splitwiseId but a distinct
   * paidByMemberId, so this stays a natural, idempotent key instead of needing a
   * metadata marker on secondary rows. See splitwise-mapper.ts.
   */
  @Column({ type: 'bigint', nullable: true, name: 'splitwise_id' })
  splitwiseId!: string | null;

  @OneToMany(() => LedgerEntrySplit, (s) => s.entry)
  splits!: LedgerEntrySplit[];

  @OneToMany(() => LedgerEntryAttachment, (a) => a.entry)
  attachments!: LedgerEntryAttachment[];
}

import { Check, Column, Entity, Index, JoinColumn, ManyToOne, OneToMany } from 'typeorm';
import { VersionedSoftDeletableEntity } from '../common/base.entity';
import { MoneyColumn } from '../common/money';
import { Account } from './account.entity';
import { Category } from './category.entity';
import { DocumentProcessingRequest } from './document-processing-request.entity';
import { LedgerEntry } from './ledger-entry.entity';
import { PaymentMode, TransactionSource, TransactionStatus, TransactionType } from './enums';
import { RecurrenceRule } from './recurrence-rule.entity';
import { TransactionAttachment } from './transaction-attachment.entity';
import { TransactionLineItem } from './transaction-line-item.entity';
import { TransactionTag } from './transaction-tag.entity';
import { User } from './user.entity';

@Entity({ name: 'transactions' })
@Index(['userId', 'date'])
@Index(['accountId', 'date'])
@Index(['userId', 'type', 'date'])
@Index(['userId', 'categoryId', 'date'])
@Index(['sourceKind', 'sourceRef'])
@Index('ix_transactions__user_active', ['userId', 'date'], {
  where: '"deleted_at" IS NULL',
})
@Index('ix_transactions__account_active', ['accountId', 'date'], {
  where: '"deleted_at" IS NULL',
})
@Check(`"amount" >= 0`)
@Check(`"currency" = upper("currency") AND length("currency") = 3`)
@Check(`"transfer_to_account_id" IS NULL OR "type" = 'transfer'`)
@Check(`("type" = 'transfer') = ("transfer_to_account_id" IS NOT NULL)`)
export class Transaction extends VersionedSoftDeletableEntity {
  @Column({ type: 'uuid', name: 'user_id' })
  userId!: string;

  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ type: 'uuid', name: 'account_id' })
  accountId!: string;

  @ManyToOne(() => Account, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'account_id' })
  account!: Account;

  @Column({ type: 'uuid', nullable: true, name: 'category_id' })
  categoryId!: string | null;

  @ManyToOne(() => Category, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'category_id' })
  category!: Category | null;

  @Column({ type: 'varchar', length: 500 })
  description!: string;

  @MoneyColumn()
  amount!: number;

  @Column({ type: 'enum', enum: TransactionType, enumName: 'transaction_type' })
  type!: TransactionType;

  @Column({ type: 'date' })
  date!: Date;

  @Column({ type: 'char', length: 3, default: 'USD' })
  currency!: string;

  @Column({
    type: 'enum',
    enum: TransactionSource,
    default: TransactionSource.MANUAL,
    enumName: 'transaction_source',
    name: 'source_kind',
  })
  sourceKind!: TransactionSource;

  @Column({ type: 'uuid', nullable: true, name: 'source_ref' })
  sourceRef!: string | null;

  @Column({ type: 'text', nullable: true })
  notes!: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  location!: string | null;

  @Column({ type: 'varchar', length: 120, nullable: true, name: 'reference_number' })
  referenceNumber!: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true, name: 'merchant_name' })
  merchantName!: string | null;

  @Column({ type: 'varchar', length: 120, nullable: true, name: 'ai_display_name' })
  aiDisplayName!: string | null;

  @Column({ type: 'varchar', length: 64, nullable: true, name: 'ai_icon_key' })
  aiIconKey!: string | null;

  // Transfer pair: each transfer is recorded as two rows, each pointing to its counterparty.
  @Column({ type: 'uuid', nullable: true, name: 'transfer_to_account_id' })
  transferToAccountId!: string | null;

  @ManyToOne(() => Account, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'transfer_to_account_id' })
  transferToAccount!: Account | null;

  @Column({ type: 'uuid', nullable: true, name: 'transfer_pair_id' })
  transferPairId!: string | null;

  @ManyToOne(() => Transaction, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'transfer_pair_id' })
  transferPair!: Transaction | null;

  // Soft-merge: original transaction marked merged into another (e.g. duplicate detection).
  @Column({ type: 'uuid', nullable: true, name: 'merged_into_id' })
  mergedIntoId!: string | null;

  @ManyToOne(() => Transaction, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'merged_into_id' })
  mergedInto!: Transaction | null;

  @Column({ type: 'timestamptz', nullable: true, name: 'merged_at' })
  mergedAt!: Date | null;

  @Column({
    type: 'uuid',
    array: true,
    default: () => "'{}'::uuid[]",
    name: 'duplicate_exclusion_ids',
  })
  duplicateExclusionIds!: string[];

  @Column({ type: 'uuid', nullable: true, name: 'document_request_id' })
  documentRequestId!: string | null;

  @ManyToOne(() => DocumentProcessingRequest, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'document_request_id' })
  documentRequest!: DocumentProcessingRequest | null;

  @Column({ type: 'uuid', nullable: true, name: 'recurrence_rule_id' })
  recurrenceRuleId!: string | null;

  @ManyToOne(() => RecurrenceRule, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'recurrence_rule_id' })
  recurrenceRule!: RecurrenceRule | null;

  @Column({ type: 'uuid', nullable: true, name: 'ledger_entry_id' })
  ledgerEntryId!: string | null;

  @ManyToOne(() => LedgerEntry, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'ledger_entry_id' })
  ledgerEntry!: LedgerEntry | null;

  @Column({ type: 'boolean', default: false, name: 'review_required' })
  reviewRequired!: boolean;

  @Column({ type: 'text', nullable: true, name: 'review_notes' })
  reviewNotes!: string | null;

  @Column({
    type: 'enum',
    enum: TransactionStatus,
    default: TransactionStatus.CONFIRMED,
    enumName: 'transaction_status',
  })
  status!: TransactionStatus;

  @Column({
    type: 'enum',
    enum: PaymentMode,
    default: PaymentMode.OTHER,
    enumName: 'payment_mode',
    name: 'payment_mode',
  })
  paymentMode!: PaymentMode;

  @Column({ type: 'jsonb', nullable: true })
  metadata!: Record<string, unknown> | null;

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

  @OneToMany(() => TransactionLineItem, (li) => li.transaction)
  lineItems!: TransactionLineItem[];

  @OneToMany(() => TransactionTag, (tt) => tt.transaction)
  tagLinks!: TransactionTag[];

  @OneToMany(() => TransactionAttachment, (a) => a.transaction)
  attachments!: TransactionAttachment[];
}

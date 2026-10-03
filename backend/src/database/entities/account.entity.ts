import { Check, Column, Entity, Index, JoinColumn, ManyToOne, OneToMany, Unique } from 'typeorm';
import { VersionedSoftDeletableEntity } from '../common/base.entity';
import { MoneyColumn } from '../common/money';
import { encryptedTransformer } from '../common/transformers';
import { AccountReconciliationStatus, AccountType } from './enums';
import { User } from './user.entity';

export interface AccountStatementMetadata {
  lastUploadedAt?: string;
  lastStatementDate?: string;
  totalStatementsUploaded?: number;
  branchName?: string;
  branchCode?: string;
  accountTypeFromStatement?: string;
}

@Entity({ name: 'accounts' })
@Unique('uq_accounts__user_id_name', ['userId', 'name'])
@Index(['userId', 'isActive'])
@Check(`"matching_confidence" BETWEEN 0 AND 100`)
@Check(`"currency" = upper("currency") AND length("currency") = 3`)
export class Account extends VersionedSoftDeletableEntity {
  @Column({ type: 'uuid', name: 'user_id' })
  userId!: string;

  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ type: 'varchar', length: 120 })
  name!: string;

  /** URL name for filters (?category=food): set by a DB trigger on insert, never changed on rename. */
  @Column({ type: 'varchar', length: 120, nullable: true, update: false })
  slug!: string | null;

  @Column({ type: 'enum', enum: AccountType, enumName: 'account_type' })
  type!: AccountType;

  @MoneyColumn({ default: 0, comment: 'Cached balance maintained by application layer' })
  balance!: number;

  @Column({ type: 'char', length: 3, default: 'USD' })
  currency!: string;

  @Column({ type: 'varchar', length: 64, nullable: true, name: 'account_number_last4' })
  accountNumberLast4!: string | null;

  @Column({
    type: 'text',
    array: true,
    default: () => "'{}'::text[]",
    name: 'alternate_account_numbers',
  })
  alternateAccountNumbers!: string[];

  @Column({ type: 'varchar', length: 120, nullable: true, name: 'bank_name' })
  bankName!: string | null;

  @Column({
    type: 'text',
    array: true,
    default: () => "'{}'::text[]",
    name: 'alternate_bank_names',
  })
  alternateBankNames!: string[];

  @Column({ type: 'varchar', length: 64, nullable: true, name: 'ifsc_code' })
  ifscCode!: string | null;

  @Column({ type: 'varchar', length: 64, nullable: true, name: 'swift_code' })
  swiftCode!: string | null;

  @Column({ type: 'varchar', length: 64, nullable: true, name: 'iban' })
  iban!: string | null;

  @Column({ type: 'varchar', length: 64, nullable: true, name: 'routing_number' })
  routingNumber!: string | null;

  @Column({ type: 'varchar', length: 64, nullable: true })
  icon!: string | null;

  @Column({ type: 'varchar', length: 16, nullable: true })
  color!: string | null;

  @Column({ type: 'boolean', default: true, name: 'is_active' })
  isActive!: boolean;

  @Column({ type: 'boolean', default: true, name: 'include_in_total' })
  includeInTotal!: boolean;

  @Column({ type: 'boolean', default: false, name: 'is_primary' })
  isPrimary!: boolean;

  @Column({ type: 'text', nullable: true })
  description!: string | null;

  @Column({
    type: 'enum',
    enum: AccountReconciliationStatus,
    default: AccountReconciliationStatus.NONE,
    enumName: 'account_reconciliation_status',
    name: 'reconciliation_status',
  })
  reconciliationStatus!: AccountReconciliationStatus;

  @Column({ type: 'timestamptz', nullable: true, name: 'last_reconciled_at' })
  lastReconciledAt!: Date | null;

  @MoneyColumn({ nullable: true })
  lastReconciledBalance!: number | null;

  @Column({
    type: 'text',
    nullable: true,
    name: 'statement_password_encrypted',
    transformer: encryptedTransformer,
  })
  statementPassword!: string | null;

  @Column({ type: 'boolean', default: false, name: 'is_temporary' })
  isTemporary!: boolean;

  @Column({ type: 'varchar', length: 255, nullable: true, name: 'temp_account_source' })
  tempAccountSource!: string | null;

  @Column({ type: 'uuid', nullable: true, name: 'linked_to_account_id' })
  linkedToAccountId!: string | null;

  @ManyToOne(() => Account, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'linked_to_account_id' })
  linkedToAccount!: Account | null;

  @OneToMany(() => Account, (a) => a.linkedToAccount)
  linkedAccounts!: Account[];

  @Column({
    type: 'text',
    array: true,
    default: () => "'{}'::text[]",
    name: 'matching_keywords',
  })
  matchingKeywords!: string[];

  @Column({ type: 'smallint', default: 100, name: 'matching_confidence' })
  matchingConfidence!: number;

  @Column({ type: 'jsonb', nullable: true, name: 'statement_metadata' })
  statementMetadata!: AccountStatementMetadata | null;
}

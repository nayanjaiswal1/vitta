import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  ManyToMany,
  OneToMany,
  JoinColumn,
  JoinTable,
  Index,
  VersionColumn,
} from 'typeorm';
import { User } from './user.entity';
import { Account } from './account.entity';
import { Category } from './category.entity';
import { Tag } from './tag.entity';
import { TransactionLineItem } from './transaction-line-item.entity';
import { Expense } from './expense.entity';

export enum TransactionType {
  INCOME = 'income',
  EXPENSE = 'expense',
  TRANSFER = 'transfer',
  LEND = 'lend',
  BORROW = 'borrow',
  GROUP = 'group',
}

export enum TransactionSource {
  MANUAL = 'manual',
  EMAIL = 'email',
  FILE_IMPORT = 'file_import',
  API = 'api',
  CHAT = 'chat',
}

export enum TransactionSourceType {
  MANUAL = 'manual',
  INVESTMENT = 'investment',
  SHARED_EXPENSE = 'shared_expense',
  RECURRING = 'recurring',
}

export enum TransactionStatus {
  DRAFT = 'draft',
  PENDING_REVIEW = 'pending_review',
  CONFIRMED = 'confirmed',
  SETTLED = 'settled',
  CANCELLED = 'cancelled',
}

export enum TransactionScope {
  PERSONAL = 'personal',
  SHARED = 'shared',
  GROUP = 'group',
  FAMILY = 'family',
  LEND = 'lend',
  BORROW = 'borrow',
}

export enum TransactionDirection {
  INCOME = 'income',
  EXPENSE = 'expense',
  TRANSFER = 'transfer',
}

export enum PaymentMode {
  CASH = 'cash',
  CARD = 'card',
  BANK_TRANSFER = 'bank_transfer',
  CHECK = 'check',
  DIGITAL_WALLET = 'digital_wallet',
  OTHER = 'other',
}

@Entity('transactions')
@Index(['userId', 'isDeleted', 'date'])
@Index(['userId', 'isDeleted', 'type'])
@Index(['accountId', 'isDeleted', 'date'])
@Index(['sourceType', 'sourceId'])
export class Transaction {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  description: string;

  @Column({ type: 'decimal', precision: 15, scale: 2 })
  amount: number;

  @Column({ type: 'enum', enum: TransactionType })
  type: TransactionType;

  @Column({ type: 'date' })
  date: Date;

  @Column({ default: 'USD' })
  currency: string;

  @Column({ type: 'enum', enum: TransactionSource, default: TransactionSource.MANUAL })
  source: TransactionSource;

  @Column({ type: 'text', nullable: true })
  notes: string;

  @Column({ nullable: true })
  location: string;

  @Column({ type: 'simple-array', nullable: true })
  attachments: string[];

  @Column({ nullable: true })
  referenceNumber: string;

  @Column({ default: false })
  isRecurring: boolean;

  @Column({ nullable: true })
  recurringFrequency: string;

  @Column({ nullable: true })
  transferToAccountId: string;

  @Column({ nullable: true })
  groupTransactionId: string;

  @Column({ nullable: true })
  lendBorrowId: string;

  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, unknown>;

  // Merge/duplicate detection fields
  @Column({ nullable: true })
  mergedIntoId?: string;

  @Column({ default: false })
  isMerged: boolean;

  @Column({ type: 'timestamp', nullable: true })
  mergedAt?: Date;

  @Column({ type: 'simple-array', nullable: true })
  duplicateExclusions: string[];

  // Source tracking for navigation
  @Column({
    type: 'enum',
    enum: TransactionSourceType,
    default: TransactionSourceType.MANUAL,
  })
  sourceType: TransactionSourceType;

  @Column({ nullable: true })
  sourceId: string;

  // Statement import tracking
  @Column({ nullable: true })
  statementId: string; // Reference to document_processing_request.id

  @Column({ default: false })
  isSelfTransfer: boolean; // Flag for transfers between own accounts

  @Column({ nullable: true })
  linkedTransactionId: string; // For self-transfers, links to the corresponding transaction

  // Review fields
  @Column({ default: false })
  reviewRequired: boolean;

  @Column({ type: 'text', nullable: true })
  reviewNotes: string;

  // Transaction status
  @Column({
    type: 'enum',
    enum: TransactionStatus,
    default: TransactionStatus.CONFIRMED,
  })
  status: TransactionStatus;

  // Transaction scope
  @Column({
    type: 'enum',
    enum: TransactionScope,
    default: TransactionScope.PERSONAL,
  })
  scope: TransactionScope;

  // Transaction direction
  @Column({
    type: 'enum',
    enum: TransactionDirection,
    default: TransactionDirection.EXPENSE,
  })
  direction: TransactionDirection;

  // Payment mode
  @Column({
    type: 'enum',
    enum: PaymentMode,
    default: PaymentMode.OTHER,
  })
  paymentMode: PaymentMode;

  @Column()
  userId: string;

  @ManyToOne(() => User, (user) => user.transactions, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column()
  accountId: string;

  @ManyToOne(() => Account, (account) => account.transactions, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'accountId' })
  account: Account;

  @Column({ nullable: true })
  categoryId: string;

  @ManyToOne(() => Category, (category) => category.transactions, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'categoryId' })
  category: Category;

  @ManyToMany(() => Tag, (tag) => tag.transactions)
  @JoinTable({
    name: 'transaction_tags',
    joinColumn: { name: 'transactionId', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'tagId', referencedColumnName: 'id' },
  })
  tags: Tag[];

  @OneToMany(() => TransactionLineItem, (lineItem) => lineItem.transaction)
  lineItems: TransactionLineItem[];

  @OneToMany(() => Expense, (expense) => expense.transaction)
  expenses: Expense[];

  @Column({ default: false })
  isDeleted: boolean;

  @Column({ default: true })
  isVerified: boolean;

  @VersionColumn()
  version: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @Column({ nullable: true })
  createdBy: string;

  @Column({ nullable: true })
  updatedBy: string;
}

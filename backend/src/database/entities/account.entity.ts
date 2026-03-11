import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
  VersionColumn,
} from 'typeorm';
import { User } from './user.entity';
import { Transaction } from './transaction.entity';

export enum AccountType {
  BANK = 'bank',
  WALLET = 'wallet',
  CASH = 'cash',
  CARD = 'card',
  INVESTMENT = 'investment',
  OTHER = 'other',
}

export enum AccountReconciliationStatus {
  NONE = 'none',
  IN_PROGRESS = 'in_progress',
  RECONCILED = 'reconciled',
}

@Entity('accounts')
export class Account {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column({ type: 'enum', enum: AccountType })
  type: AccountType;

  @Column({ type: 'decimal', precision: 15, scale: 2, default: 0 })
  balance: number;

  @Column({ default: 'USD' })
  currency: string;

  @Column({ nullable: true })
  accountNumber: string; // Primary account number from user input

  @Column({ type: 'simple-array', nullable: true })
  alternateAccountNumbers: string[]; // Other account numbers found in statements (partial, masked)

  @Column({ nullable: true })
  bankName: string;

  @Column({ type: 'simple-array', nullable: true })
  alternateBankNames: string[]; // Different bank name variations found in statements

  @Column({ nullable: true })
  icon: string;

  @Column({ nullable: true })
  color: string;

  @Column({ default: true })
  isActive: boolean;

  @Column({ default: true })
  includeInTotal: boolean;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({
    type: 'enum',
    enum: AccountReconciliationStatus,
    default: AccountReconciliationStatus.NONE,
  })
  reconciliationStatus: AccountReconciliationStatus;

  @Column({ type: 'timestamp', nullable: true })
  lastReconciledAt: Date;

  @Column({ type: 'decimal', precision: 15, scale: 2, nullable: true })
  lastReconciledBalance: number;

  @Column({ type: 'text', nullable: true })
  statementPassword: string; // Encrypted password for password-protected statements

  @Column({ default: false })
  isTemporary: boolean; // True if account was auto-created from email/statement

  @Column({ type: 'text', nullable: true })
  tempAccountSource: string; // Source of temp account (e.g., 'email:sender@example.com', 'statement:filename.pdf')

  @Column({ type: 'uuid', nullable: true })
  linkedToAccountId: string; // If temp account, which real account it's linked to

  @Column({ default: false })
  isPrimary: boolean; // True if this is the user's primary account

  // Statement metadata for matching and verification
  @Column({ type: 'jsonb', nullable: true })
  statementMetadata: {
    lastUploadedAt?: Date;
    lastStatementDate?: Date;
    totalStatementsUploaded?: number;
    accountHolderName?: string; // From statements
    branchName?: string;
    branchCode?: string;
    ifscCode?: string; // For Indian banks
    swiftCode?: string; // For international
    sortCode?: string; // For UK banks
    routingNumber?: string; // For US banks
    iban?: string; // International Bank Account Number
    accountType?: string; // Savings, Current, Credit Card, etc. from statement
    lastKnownBalance?: number;
    lastBalanceDate?: Date;
    averageMonthlyBalance?: number;
    customerIdFromStatement?: string;
  };

  // Account matching confidence for email parsing
  @Column({ type: 'jsonb', nullable: true })
  matchingKeywords: string[]; // Keywords that identify this account (for email matching)

  @Column({ default: 100 })
  matchingConfidence: number; // 0-100, how confident we are in auto-matching

  @Column()
  userId: string;

  @ManyToOne(() => User, (user) => user.accounts, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @OneToMany(() => Transaction, (transaction) => transaction.account)
  transactions: Transaction[];

  @VersionColumn()
  version: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

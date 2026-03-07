import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { User } from './user.entity';
import { Account } from './account.entity';
import { Transaction } from './transaction.entity';
import { DocumentProcessingRequest } from './document-processing-request.entity';
import { DocumentProcessingResponse } from './document-processing-response.entity';

export enum ExpenseStatus {
  CONFIRMED = 'confirmed',
}

@Entity('expenses')
@Index(['userId', 'documentRequestId'])
@Index(['transactionId'])
export class Expense {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  userId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column()
  transactionId: string;

  @ManyToOne(() => Transaction, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'transactionId' })
  transaction: Transaction;

  @Column()
  accountId: string;

  @ManyToOne(() => Account, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'accountId' })
  account: Account;

  @Column()
  documentRequestId: string;

  @ManyToOne(() => DocumentProcessingRequest, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'documentRequestId' })
  documentRequest: DocumentProcessingRequest;

  @Column({ nullable: true })
  documentResponseId: string | null;

  @ManyToOne(() => DocumentProcessingResponse, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'documentResponseId' })
  documentResponse?: DocumentProcessingResponse | null;

  @Column({ nullable: true })
  merchantName: string | null;

  @Column({ nullable: true })
  invoiceNumber: string | null;

  @Column({ nullable: true })
  description: string | null;

  @Column({ nullable: true })
  lineItemIndex: number | null;

  @Column({ type: 'decimal', precision: 15, scale: 2 })
  amount: number;

  @Column({ default: 'USD' })
  currency: string;

  @Column({ type: 'date' })
  expenseDate: Date;

  @Column({ type: 'enum', enum: ExpenseStatus, default: ExpenseStatus.CONFIRMED })
  status: ExpenseStatus;

  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, unknown> | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

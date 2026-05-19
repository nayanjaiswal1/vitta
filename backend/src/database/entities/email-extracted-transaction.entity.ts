import { Check, Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../common/base.entity';
import { MoneyColumn } from '../common/money';
import { numericTransformer } from '../common/transformers';
import { EmailMessage } from './email-message.entity';
import { TransactionType } from './enums';
import { Transaction } from './transaction.entity';

@Entity({ name: 'email_extracted_transactions' })
@Index(['emailMessageId'])
@Index(['committedTransactionId'])
@Check(`"amount" >= 0`)
@Check(`"confidence" BETWEEN 0 AND 1`)
export class EmailExtractedTransaction extends BaseEntity {
  @Column({ type: 'uuid', name: 'email_message_id' })
  emailMessageId!: string;

  @ManyToOne(() => EmailMessage, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'email_message_id' })
  emailMessage!: EmailMessage;

  @MoneyColumn()
  amount!: number;

  @Column({ type: 'char', length: 3, default: 'USD' })
  currency!: string;

  @Column({ type: 'date', name: 'transaction_date' })
  transactionDate!: Date;

  @Column({ type: 'varchar', length: 500 })
  description!: string;

  @Column({ type: 'varchar', length: 255, nullable: true, name: 'merchant_name' })
  merchantName!: string | null;

  @Column({ type: 'enum', enum: TransactionType, enumName: 'transaction_type' })
  type!: TransactionType;

  @Column({ type: 'numeric', precision: 5, scale: 4, transformer: numericTransformer })
  confidence!: number;

  @Column({ type: 'uuid', nullable: true, name: 'committed_transaction_id' })
  committedTransactionId!: string | null;

  @ManyToOne(() => Transaction, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'committed_transaction_id' })
  committedTransaction!: Transaction | null;

  @Column({ type: 'varchar', length: 40, name: 'ai_provider' })
  aiProvider!: string;

  @Column({ type: 'varchar', length: 80, nullable: true, name: 'ai_model' })
  aiModel!: string | null;

  @Column({ type: 'jsonb', nullable: true, name: 'raw_data' })
  rawData!: Record<string, unknown> | null;

  @Column({ type: 'jsonb', nullable: true, name: 'user_edits' })
  userEdits!: Record<string, unknown> | null;
}

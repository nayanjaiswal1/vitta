import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { Household } from './household.entity';
import { Transaction } from '@modules/transactions/entities/transaction.entity';
import { User } from '@modules/auth/entities/user.entity';

export enum PrivacyRuleType {
  FULLY_HIDDEN = 'FULLY_HIDDEN',
  MASKED_DETAILS = 'MASKED_DETAILS',
  CATEGORY_ONLY = 'CATEGORY_ONLY',
  TEMPORARY_HIDDEN = 'TEMPORARY_HIDDEN',
}

export interface MaskingOptions {
  showCategory?: boolean;
  showDate?: boolean;
  showPartialAmount?: boolean;
  aliasDescription?: string;
}

@Entity('transaction_privacy_rules')
@Index(['transactionId'])
@Index(['householdId'])
@Index(['expiresAt'])
@Index('idx_privacy_rules_hidden_from', { synchronize: false }) // GIN index
export class TransactionPrivacyRule {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  transactionId: string;

  @ManyToOne(() => Transaction, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'transactionId' })
  transaction: Transaction;

  @Column({ type: 'uuid' })
  householdId: string;

  @ManyToOne(() => Household, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'householdId' })
  household: Household;

  // Privacy
  @Column({ type: 'enum', enum: PrivacyRuleType })
  type: PrivacyRuleType;

  @Column({ type: 'uuid', array: true })
  hiddenFrom: string[];

  @Column({ type: 'boolean', default: false })
  hideDetails: boolean;

  // Masking rules
  @Column({ type: 'jsonb', nullable: true })
  maskingOptions: MaskingOptions | null;

  // Audit
  @Column({ type: 'uuid' })
  createdBy: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'createdBy' })
  creator: User;

  @CreateDateColumn()
  createdAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  expiresAt: Date | null;
}

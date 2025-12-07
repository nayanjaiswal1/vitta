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
import { TransactionType } from './transaction.entity';

@Entity('transaction_patterns')
@Index(['userId', 'description'])
@Index(['userId', 'merchantName'])
@Index(['userId', 'usageCount'])
export class TransactionPattern {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  userId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  // Pattern matching fields
  @Column({ type: 'text' })
  description: string;

  @Column({ nullable: true })
  merchantName?: string;

  @Column({ type: 'simple-array', nullable: true })
  keywords: string[];

  // Suggested values
  @Column({ type: 'enum', enum: TransactionType })
  suggestedType: TransactionType;

  @Column({ nullable: true })
  suggestedCategoryId?: string;

  @Column({ nullable: true })
  suggestedAccountId?: string;

  @Column({ type: 'simple-array', nullable: true })
  suggestedTagIds?: string[];

  @Column({ type: 'decimal', precision: 15, scale: 2, nullable: true })
  averageAmount?: number;

  @Column({ type: 'decimal', precision: 15, scale: 2, nullable: true })
  lastAmount?: number;

  @Column({ nullable: true })
  suggestedLocation?: string;

  @Column({ type: 'text', nullable: true })
  suggestedNotes?: string;

  // Pattern metadata
  @Column({ default: 1 })
  usageCount: number;

  @Column({ type: 'timestamp' })
  lastUsedAt: Date;

  @Column({ type: 'timestamp' })
  firstUsedAt: Date;

  // Confidence score (0-100)
  @Column({ type: 'int', default: 50 })
  confidence: number;

  // Auto-learn flag
  @Column({ default: true })
  isAutoLearned: boolean;

  // User can disable specific patterns
  @Column({ default: true })
  isActive: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

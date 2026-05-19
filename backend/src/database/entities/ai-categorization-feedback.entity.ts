import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../common/base.entity';
import { numericTransformer } from '../common/transformers';
import { AICategorizationFeedbackKind } from './enums';
import { Category } from './category.entity';
import { Transaction } from './transaction.entity';
import { User } from './user.entity';

@Entity({ name: 'ai_categorization_feedback' })
@Index(['userId', 'createdAt'])
@Index(['transactionId'])
export class AiCategorizationFeedback extends BaseEntity {
  @Column({ type: 'uuid', name: 'user_id' })
  userId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ type: 'uuid', name: 'transaction_id' })
  transactionId!: string;

  @ManyToOne(() => Transaction, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'transaction_id' })
  transaction!: Transaction;

  @Column({ type: 'uuid', nullable: true, name: 'suggested_category_id' })
  suggestedCategoryId!: string | null;

  @ManyToOne(() => Category, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'suggested_category_id' })
  suggestedCategory!: Category | null;

  @Column({ type: 'uuid', nullable: true, name: 'accepted_category_id' })
  acceptedCategoryId!: string | null;

  @ManyToOne(() => Category, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'accepted_category_id' })
  acceptedCategory!: Category | null;

  @Column({
    type: 'enum',
    enum: AICategorizationFeedbackKind,
    enumName: 'ai_categorization_feedback_kind',
  })
  kind!: AICategorizationFeedbackKind;

  @Column({
    type: 'numeric',
    precision: 5,
    scale: 4,
    nullable: true,
    transformer: numericTransformer,
  })
  confidence!: number | null;

  @Column({ type: 'text', nullable: true })
  notes!: string | null;
}

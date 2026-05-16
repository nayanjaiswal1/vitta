import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { SoftDeletableEntity } from '../common/base.entity';
import { Category } from './category.entity';
import { User } from './user.entity';

@Entity({ name: 'transaction_patterns' })
@Index(['userId'])
@Index(['userId', 'isActive'])
export class TransactionPattern extends SoftDeletableEntity {
  @Column({ type: 'uuid', name: 'user_id' })
  userId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ type: 'varchar', length: 255 })
  name!: string;

  @Column({ type: 'text', nullable: true })
  description!: string | null;

  @Column({
    type: 'text',
    array: true,
    default: () => "'{}'::text[]",
    name: 'keywords',
  })
  keywords!: string[];

  @Column({ type: 'varchar', length: 120, nullable: true, name: 'merchant_name' })
  merchantName!: string | null;

  @Column({ type: 'varchar', length: 120, nullable: true, name: 'merchant_pattern' })
  merchantPattern!: string | null;

  @Column({ type: 'uuid', nullable: true, name: 'suggested_category_id' })
  suggestedCategoryId!: string | null;

  @ManyToOne(() => Category, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'suggested_category_id' })
  suggestedCategory!: Category | null;

  @Column({ type: 'varchar', length: 20, nullable: true, name: 'suggested_type' })
  suggestedType!: string | null;

  @Column({ type: 'uuid', nullable: true, name: 'suggested_account_id' })
  suggestedAccountId!: string | null;

  @Column({
    type: 'uuid',
    array: true,
    default: () => "'{}'::uuid[]",
    name: 'suggested_tag_ids',
  })
  suggestedTagIds!: string[];

  @Column({ type: 'varchar', length: 255, nullable: true, name: 'suggested_location' })
  suggestedLocation!: string | null;

  @Column({ type: 'text', nullable: true, name: 'suggested_notes' })
  suggestedNotes!: string | null;

  @Column({ type: 'numeric', precision: 19, scale: 4, nullable: true, name: 'average_amount' })
  averageAmount!: string | null;

  @Column({ type: 'numeric', precision: 19, scale: 4, nullable: true, name: 'last_amount' })
  lastAmount!: string | null;

  @Column({ type: 'int', default: 0, name: 'match_count' })
  matchCount!: number;

  @Column({ type: 'numeric', precision: 5, scale: 2, default: 50, name: 'confidence' })
  confidence!: string;

  @Column({ type: 'boolean', default: false, name: 'is_auto_learned' })
  isAutoLearned!: boolean;

  @Column({ type: 'boolean', default: true, name: 'is_active' })
  isActive!: boolean;

  @Column({ type: 'timestamptz', nullable: true, name: 'last_used_at' })
  lastUsedAt!: Date | null;

  @Column({ type: 'timestamptz', nullable: true, name: 'first_used_at' })
  firstUsedAt!: Date | null;
}

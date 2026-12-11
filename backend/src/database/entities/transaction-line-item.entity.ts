import { Check, Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../common/base.entity';
import { MoneyColumn } from '../common/money';
import { Category } from './category.entity';
import { Transaction } from './transaction.entity';

@Entity({ name: 'transaction_line_items' })
@Index(['transactionId', 'sortOrder'])
@Check(`"amount" >= 0`)
export class TransactionLineItem extends BaseEntity {
  @Column({ type: 'uuid', name: 'transaction_id' })
  transactionId!: string;

  @ManyToOne(() => Transaction, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'transaction_id' })
  transaction!: Transaction;

  @Column({ type: 'uuid', nullable: true, name: 'category_id' })
  categoryId!: string | null;

  @ManyToOne(() => Category, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'category_id' })
  category!: Category | null;

  @Column({ type: 'varchar', length: 500 })
  description!: string;

  @MoneyColumn()
  amount!: number;

  @Column({ type: 'numeric', precision: 10, scale: 4, default: 1 })
  quantity!: string;

  @Column({ type: 'int', name: 'sort_order' })
  sortOrder!: number;

  /** Stable product name from the AI ("Amul Taaza Milk 1L"); groups purchases of one thing. */
  @Column({ type: 'varchar', length: 200, nullable: true })
  product!: string | null;

  /** Pack size or measure ("1 L", "500 g"). */
  @Column({ type: 'varchar', length: 40, nullable: true })
  unit!: string | null;

  /** lucide icon name (ITEM_ICON_VOCABULARY). */
  @Column({ type: 'varchar', length: 40, nullable: true })
  icon!: string | null;

  /** regular (bought again and again) | once | charge (tax, delivery, fee). See line-items.ts. */
  @Column({ type: 'varchar', length: 10, nullable: true })
  repeat!: string | null;
}

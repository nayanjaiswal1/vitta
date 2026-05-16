import {
  Check,
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
} from 'typeorm';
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
}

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
import { Invoice } from './invoice.entity';

@Entity({ name: 'invoice_line_items' })
@Index(['invoiceId', 'sortOrder'])
@Check(`"quantity" > 0 AND "unit_price" >= 0 AND "amount" >= 0`)
export class InvoiceLineItem extends BaseEntity {
  @Column({ type: 'uuid', name: 'invoice_id' })
  invoiceId!: string;

  @ManyToOne(() => Invoice, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'invoice_id' })
  invoice!: Invoice;

  @Column({ type: 'varchar', length: 500 })
  description!: string;

  @Column({ type: 'int', default: 1 })
  quantity!: number;

  @MoneyColumn({ comment: 'Unit price in invoice currency' })
  unitPrice!: number;

  @MoneyColumn()
  amount!: number;

  @Column({ type: 'int', default: 0, name: 'sort_order' })
  sortOrder!: number;
}

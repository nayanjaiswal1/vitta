import { Check, Column, Entity, Index, JoinColumn, ManyToOne, OneToMany } from 'typeorm';
import { BaseEntity } from '../common/base.entity';
import { MoneyColumn } from '../common/money';
import { BillingCycle, InvoiceStatus, SubscriptionTier } from './enums';
import { InvoiceLineItem } from './invoice-line-item.entity';
import { User } from './user.entity';

@Entity({ name: 'invoices' })
@Index(['userId', 'status'])
@Index(['stripeInvoiceId'], { unique: true, where: '"stripe_invoice_id" IS NOT NULL' })
@Index(['invoiceNumber'], { unique: true })
@Check(`"total" >= 0 AND "subtotal" >= 0 AND "tax" >= 0 AND "discount" >= 0`)
@Check(`"currency" = upper("currency") AND length("currency") = 3`)
export class Invoice extends BaseEntity {
  @Column({ type: 'uuid', name: 'user_id' })
  userId!: string;

  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ type: 'varchar', length: 64, name: 'invoice_number' })
  invoiceNumber!: string;

  @Column({ type: 'varchar', length: 64, nullable: true, name: 'stripe_invoice_id' })
  stripeInvoiceId!: string | null;

  @Column({
    type: 'enum',
    enum: InvoiceStatus,
    default: InvoiceStatus.DRAFT,
    enumName: 'invoice_status',
  })
  status!: InvoiceStatus;

  @Column({ type: 'enum', enum: SubscriptionTier, enumName: 'subscription_tier' })
  tier!: SubscriptionTier;

  @Column({ type: 'enum', enum: BillingCycle, enumName: 'billing_cycle' })
  billingCycle!: BillingCycle;

  @MoneyColumn()
  subtotal!: number;

  @MoneyColumn({ default: 0 })
  tax!: number;

  @MoneyColumn({ default: 0 })
  discount!: number;

  @MoneyColumn()
  total!: number;

  @Column({ type: 'char', length: 3, default: 'USD' })
  currency!: string;

  @Column({ type: 'timestamptz', name: 'period_start' })
  periodStart!: Date;

  @Column({ type: 'timestamptz', name: 'period_end' })
  periodEnd!: Date;

  @Column({ type: 'timestamptz', nullable: true, name: 'due_date' })
  dueDate!: Date | null;

  @Column({ type: 'timestamptz', nullable: true, name: 'paid_at' })
  paidAt!: Date | null;

  @Column({ type: 'varchar', length: 60, nullable: true, name: 'payment_method' })
  paymentMethod!: string | null;

  @Column({ type: 'varchar', length: 1024, nullable: true, name: 'receipt_url' })
  receiptUrl!: string | null;

  @Column({ type: 'varchar', length: 1024, nullable: true, name: 'pdf_url' })
  pdfUrl!: string | null;

  @Column({ type: 'jsonb', nullable: true })
  metadata!: Record<string, unknown> | null;

  @OneToMany(() => InvoiceLineItem, (li) => li.invoice)
  lineItems!: InvoiceLineItem[];
}

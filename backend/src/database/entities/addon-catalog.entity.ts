import { Check, Column, Entity, Index } from 'typeorm';
import { BaseEntity } from '../common/base.entity';
import { MoneyColumn } from '../common/money';
import { AddonKind, BillingCycle } from './enums';

@Entity({ name: 'addon_catalog' })
@Index(['slug'], { unique: true })
@Check(`"price" >= 0`)
@Check(`"currency" = upper("currency") AND length("currency") = 3`)
export class AddonCatalog extends BaseEntity {
  @Column({ type: 'varchar', length: 80 })
  slug!: string;

  @Column({ type: 'varchar', length: 120 })
  name!: string;

  @Column({ type: 'text', nullable: true })
  description!: string | null;

  @Column({ type: 'enum', enum: AddonKind, enumName: 'addon_kind' })
  kind!: AddonKind;

  @MoneyColumn()
  price!: number;

  @Column({ type: 'char', length: 3, default: 'USD' })
  currency!: string;

  @Column({ type: 'int', nullable: true })
  quantity!: number | null;

  @Column({ type: 'varchar', length: 40, nullable: true })
  unit!: string | null;

  @Column({ type: 'boolean', default: true, name: 'is_recurring' })
  isRecurring!: boolean;

  @Column({
    type: 'enum',
    enum: BillingCycle,
    nullable: true,
    enumName: 'billing_cycle',
    name: 'billing_cycle',
  })
  billingCycle!: BillingCycle | null;

  @Column({ type: 'int', nullable: true, name: 'validity_days' })
  validityDays!: number | null;

  @Column({ type: 'boolean', default: true, name: 'is_active' })
  isActive!: boolean;

  @Column({ type: 'int', default: 0, name: 'sort_order' })
  sortOrder!: number;

  @Column({ type: 'varchar', length: 64, nullable: true, name: 'stripe_price_id' })
  stripePriceId!: string | null;

  @Column({ type: 'jsonb', nullable: true })
  metadata!: Record<string, unknown> | null;
}

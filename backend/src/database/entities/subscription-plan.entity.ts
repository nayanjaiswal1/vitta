import { Check, Column, Entity, Index } from 'typeorm';
import { BaseEntity } from '../common/base.entity';
import { MoneyColumn } from '../common/money';
import { SubscriptionTier } from './enums';

@Entity({ name: 'subscription_plans' })
@Index(['tier'], { unique: true })
@Check(`"monthly_price" >= 0 AND "yearly_price" >= 0`)
@Check(`"currency" = upper("currency") AND length("currency") = 3`)
export class SubscriptionPlan extends BaseEntity {
  @Column({
    type: 'enum',
    enum: SubscriptionTier,
    enumName: 'subscription_tier',
  })
  tier!: SubscriptionTier;

  @Column({ type: 'varchar', length: 120 })
  name!: string;

  @Column({ type: 'text', nullable: true })
  description!: string | null;

  @MoneyColumn({ comment: 'Monthly retail price' })
  monthlyPrice!: number;

  @MoneyColumn({ comment: 'Yearly retail price' })
  yearlyPrice!: number;

  @Column({ type: 'char', length: 3, default: 'USD' })
  currency!: string;

  @Column({ type: 'jsonb', nullable: true })
  limits!: Record<string, number | null> | null;

  @Column({ type: 'text', array: true, default: () => "'{}'::text[]" })
  features!: string[];

  @Column({ type: 'boolean', default: true, name: 'is_active' })
  isActive!: boolean;

  @Column({ type: 'boolean', default: false, name: 'is_popular' })
  isPopular!: boolean;

  @Column({ type: 'int', default: 0, name: 'sort_order' })
  sortOrder!: number;

  @Column({ type: 'varchar', length: 64, nullable: true, name: 'stripe_monthly_price_id' })
  stripeMonthlyPriceId!: string | null;

  @Column({ type: 'varchar', length: 64, nullable: true, name: 'stripe_yearly_price_id' })
  stripeYearlyPriceId!: string | null;
}

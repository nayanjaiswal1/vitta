import { Check, Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../common/base.entity';
import { MoneyColumn } from '../common/money';
import { numericTransformer } from '../common/transformers';
import { BillingCycle, SubscriptionStatus, SubscriptionTier } from './enums';
import { User } from './user.entity';

@Entity({ name: 'subscriptions' })
@Index(['userId', 'status'])
@Index('uq_subscriptions__user_active', ['userId'], {
  unique: true,
  where: "\"status\" IN ('trialing','active','past_due')",
})
@Check(`"price" IS NULL OR "price" >= 0`)
@Check(`"currency" = upper("currency") AND length("currency") = 3`)
export class Subscription extends BaseEntity {
  @Column({ type: 'uuid', name: 'user_id' })
  userId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({
    type: 'enum',
    enum: SubscriptionTier,
    default: SubscriptionTier.FREE,
    enumName: 'subscription_tier',
  })
  tier!: SubscriptionTier;

  @Column({
    type: 'enum',
    enum: SubscriptionStatus,
    default: SubscriptionStatus.ACTIVE,
    enumName: 'subscription_status',
  })
  status!: SubscriptionStatus;

  @Column({
    type: 'enum',
    enum: BillingCycle,
    nullable: true,
    enumName: 'billing_cycle',
    name: 'billing_cycle',
  })
  billingCycle!: BillingCycle | null;

  @Column({
    type: 'numeric',
    precision: 19,
    scale: 4,
    nullable: true,
    transformer: numericTransformer,
  })
  price!: number | null;

  @Column({ type: 'char', length: 3, default: 'USD' })
  currency!: string;

  @Column({ type: 'varchar', length: 64, nullable: true, name: 'stripe_subscription_id' })
  stripeSubscriptionId!: string | null;

  @Column({ type: 'varchar', length: 64, nullable: true, name: 'stripe_price_id' })
  stripePriceId!: string | null;

  @Column({ type: 'timestamptz', nullable: true, name: 'current_period_start' })
  currentPeriodStart!: Date | null;

  @Column({ type: 'timestamptz', nullable: true, name: 'current_period_end' })
  currentPeriodEnd!: Date | null;

  @Column({ type: 'timestamptz', nullable: true, name: 'trial_start' })
  trialStart!: Date | null;

  @Column({ type: 'timestamptz', nullable: true, name: 'trial_end' })
  trialEnd!: Date | null;

  @Column({ type: 'timestamptz', nullable: true, name: 'canceled_at' })
  canceledAt!: Date | null;

  @Column({ type: 'boolean', default: false, name: 'cancel_at_period_end' })
  cancelAtPeriodEnd!: boolean;

  @Column({ type: 'jsonb', nullable: true })
  metadata!: Record<string, unknown> | null;
}

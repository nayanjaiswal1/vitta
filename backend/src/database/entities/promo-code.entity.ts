import { Check, Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../common/base.entity';
import { MoneyColumn } from '../common/money';
import { numericTransformer } from '../common/transformers';
import { PromoCodeKind, PromoCodeStatus, SubscriptionTier } from './enums';
import { User } from './user.entity';

@Entity({ name: 'promo_codes' })
@Index(['code'], { unique: true })
@Index(['status', 'validUntil'])
@Check(`"max_uses" IS NULL OR "max_uses" > 0`)
@Check(`"max_uses_per_user" IS NULL OR "max_uses_per_user" > 0`)
@Check(`"current_uses" >= 0`)
@Check(`"free_trial_days" IS NULL OR "free_trial_days" >= 0`)
@Check(`"discount_value" IS NULL OR "discount_value" >= 0`)
@Check(`"minimum_purchase_amount" IS NULL OR "minimum_purchase_amount" >= 0`)
export class PromoCode extends BaseEntity {
  @Column({ type: 'varchar', length: 64 })
  code!: string;

  @Column({ type: 'enum', enum: PromoCodeKind, enumName: 'promo_code_kind' })
  kind!: PromoCodeKind;

  @Column({
    type: 'numeric',
    precision: 19,
    scale: 4,
    nullable: true,
    name: 'discount_value',
    transformer: numericTransformer,
  })
  discountValue!: number | null;

  @Column({ type: 'int', nullable: true, name: 'free_trial_days' })
  freeTrialDays!: number | null;

  @Column({ type: 'text', nullable: true })
  description!: string | null;

  @Column({ type: 'int', nullable: true, name: 'max_uses' })
  maxUses!: number | null;

  @Column({ type: 'int', default: 0, name: 'current_uses' })
  currentUses!: number;

  @Column({ type: 'int', nullable: true, name: 'max_uses_per_user' })
  maxUsesPerUser!: number | null;

  @Column({ type: 'timestamptz', nullable: true, name: 'valid_from' })
  validFrom!: Date | null;

  @Column({ type: 'timestamptz', nullable: true, name: 'valid_until' })
  validUntil!: Date | null;

  @MoneyColumn({ nullable: true, comment: 'Minimum purchase amount in the promo currency' })
  minimumPurchaseAmount!: number | null;

  @Column({
    type: 'enum',
    enum: SubscriptionTier,
    array: true,
    default: () => "'{}'::subscription_tier[]",
    enumName: 'subscription_tier',
    name: 'applicable_tiers',
  })
  applicableTiers!: SubscriptionTier[];

  @Column({
    type: 'enum',
    enum: PromoCodeStatus,
    default: PromoCodeStatus.ACTIVE,
    enumName: 'promo_code_status',
  })
  status!: PromoCodeStatus;

  @Column({ type: 'uuid', nullable: true, name: 'created_by_user_id' })
  createdByUserId!: string | null;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'created_by_user_id' })
  createdByUser!: User | null;

  @Column({ type: 'jsonb', nullable: true })
  metadata!: Record<string, unknown> | null;
}

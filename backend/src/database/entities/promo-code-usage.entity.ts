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
import { PromoCode } from './promo-code.entity';
import { User } from './user.entity';

@Entity({ name: 'promo_code_usages' })
@Index(['promoCodeId', 'userId'])
@Check(`"discount_applied" >= 0 AND "original_amount" >= 0 AND "final_amount" >= 0`)
export class PromoCodeUsage extends BaseEntity {
  @Column({ type: 'uuid', name: 'promo_code_id' })
  promoCodeId!: string;

  @ManyToOne(() => PromoCode, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'promo_code_id' })
  promoCode!: PromoCode;

  @Column({ type: 'uuid', name: 'user_id' })
  userId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @MoneyColumn()
  discountApplied!: number;

  @MoneyColumn()
  originalAmount!: number;

  @MoneyColumn()
  finalAmount!: number;

  @Column({ type: 'char', length: 3, default: 'USD' })
  currency!: string;

  @Column({ type: 'uuid', nullable: true, name: 'invoice_id' })
  invoiceId!: string | null;

  @Column({ type: 'jsonb', nullable: true })
  metadata!: Record<string, unknown> | null;
}

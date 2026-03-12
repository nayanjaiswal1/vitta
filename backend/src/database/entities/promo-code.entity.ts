import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from './user.entity';

export enum PromoCodeType {
  PERCENTAGE = 'percentage',
  FIXED_AMOUNT = 'fixed_amount',
  FREE_TRIAL = 'free_trial',
}

export enum PromoCodeStatus {
  ACTIVE = 'active',
  EXPIRED = 'expired',
  DISABLED = 'disabled',
  USED_UP = 'used_up',
}

@Entity('promo_codes')
export class PromoCode {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  code: string;

  @Column()
  type: PromoCodeType;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  discountValue: number; // Percentage (0-100) or fixed amount

  @Column({ type: 'int', nullable: true })
  freeTrialDays: number;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'int', nullable: true })
  maxUses: number; // null = unlimited

  @Column({ type: 'int', default: 0 })
  currentUses: number;

  @Column({ type: 'int', nullable: true })
  maxUsesPerUser: number; // null = unlimited per user

  @Column({ type: 'timestamp', nullable: true })
  validFrom: Date;

  @Column({ type: 'timestamp', nullable: true })
  validUntil: Date;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  minimumPurchaseAmount: number;

  @Column({ type: 'simple-array', nullable: true })
  applicableTiers: string[]; // Which subscription tiers this applies to

  @Column({ default: PromoCodeStatus.ACTIVE })
  status: PromoCodeStatus;

  @Column({ type: 'uuid', nullable: true })
  createdBy: string;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'createdBy' })
  creator: User;

  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, unknown>;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

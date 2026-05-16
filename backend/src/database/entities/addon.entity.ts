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
import { AddonCatalog } from './addon-catalog.entity';
import { AddonKind, AddonStatus } from './enums';
import { User } from './user.entity';

@Entity({ name: 'addons' })
@Index(['userId', 'status'])
@Check(`"price" >= 0`)
@Check(`"currency" = upper("currency") AND length("currency") = 3`)
export class Addon extends BaseEntity {
  @Column({ type: 'uuid', name: 'user_id' })
  userId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ type: 'uuid', nullable: true, name: 'catalog_id' })
  catalogId!: string | null;

  @ManyToOne(() => AddonCatalog, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'catalog_id' })
  catalog!: AddonCatalog | null;

  @Column({ type: 'varchar', length: 120 })
  name!: string;

  @Column({ type: 'enum', enum: AddonKind, enumName: 'addon_kind' })
  kind!: AddonKind;

  @Column({
    type: 'enum',
    enum: AddonStatus,
    default: AddonStatus.ACTIVE,
    enumName: 'addon_status',
  })
  status!: AddonStatus;

  @MoneyColumn()
  price!: number;

  @Column({ type: 'char', length: 3, default: 'USD' })
  currency!: string;

  @Column({ type: 'boolean', default: false, name: 'is_recurring' })
  isRecurring!: boolean;

  @Column({ type: 'int', nullable: true })
  quantity!: number | null;

  @Column({ type: 'varchar', length: 40, nullable: true })
  unit!: string | null;

  @Column({ type: 'varchar', length: 64, nullable: true, name: 'stripe_subscription_item_id' })
  stripeSubscriptionItemId!: string | null;

  @Column({ type: 'timestamptz', nullable: true, name: 'valid_from' })
  validFrom!: Date | null;

  @Column({ type: 'timestamptz', nullable: true, name: 'valid_until' })
  validUntil!: Date | null;

  @Column({ type: 'timestamptz', nullable: true, name: 'purchased_at' })
  purchasedAt!: Date | null;

  @Column({ type: 'timestamptz', nullable: true, name: 'canceled_at' })
  canceledAt!: Date | null;

  @Column({ type: 'jsonb', nullable: true })
  metadata!: Record<string, unknown> | null;
}

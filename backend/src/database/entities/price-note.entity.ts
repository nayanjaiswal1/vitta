import { Check, Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../common/base.entity';
import { MoneyColumn } from '../common/money';
import { User } from './user.entity';

/**
 * A price the user noted without buying ("milk is ₹66 at DMart Baner"), so it can be compared
 * later. Shows on the Purchases page next to real purchases of the same product.
 */
@Entity({ name: 'price_notes' })
@Index(['userId', 'notedOn'])
@Check(`"price" >= 0`)
export class PriceNote extends BaseEntity {
  @Column({ type: 'uuid', name: 'user_id' })
  userId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ type: 'varchar', length: 200 })
  product!: string;

  /** Price for `quantity` units. */
  @MoneyColumn()
  price!: number;

  @Column({ type: 'numeric', precision: 10, scale: 4, default: 1 })
  quantity!: string;

  @Column({ type: 'varchar', length: 40, nullable: true })
  unit!: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  merchant!: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  location!: string | null;

  @Column({ type: 'varchar', length: 40, nullable: true })
  icon!: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  category!: string | null;

  @Column({ type: 'date', name: 'noted_on' })
  notedOn!: string;
}

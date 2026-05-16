import {
  Check,
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
} from 'typeorm';
import { SoftDeletableEntity } from '../common/base.entity';
import { MoneyColumn } from '../common/money';
import { Account } from './account.entity';
import { InvestmentInstrument } from './enums';
import { User } from './user.entity';

@Entity({ name: 'investment_lots' })
@Index(['userId', 'instrument'])
@Index(['accountId'])
@Check(`"quantity" > 0`)
@Check(`"invested_amount" >= 0`)
@Check(`"current_value" >= 0`)
export class InvestmentLot extends SoftDeletableEntity {
  @Column({ type: 'uuid', name: 'user_id' })
  userId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ type: 'uuid', name: 'account_id' })
  accountId!: string;

  @ManyToOne(() => Account, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'account_id' })
  account!: Account;

  @Column({ type: 'varchar', length: 120 })
  name!: string;

  @Column({ type: 'varchar', length: 32, nullable: true })
  symbol!: string | null;

  @Column({ type: 'enum', enum: InvestmentInstrument, enumName: 'investment_instrument' })
  instrument!: InvestmentInstrument;

  @Column({ type: 'numeric', precision: 28, scale: 10 })
  quantity!: string;

  @MoneyColumn({ comment: 'Total cost basis at purchase' })
  investedAmount!: number;

  @MoneyColumn({ comment: 'Last-known market value across the lot' })
  currentValue!: number;

  @Column({ type: 'char', length: 3, default: 'USD' })
  currency!: string;

  @Column({ type: 'date', name: 'purchase_date' })
  purchaseDate!: Date;

  @Column({ type: 'date', nullable: true, name: 'maturity_date' })
  maturityDate!: Date | null;

  @Column({ type: 'varchar', length: 120, nullable: true })
  broker!: string | null;

  @Column({ type: 'varchar', length: 64, nullable: true, name: 'external_account_ref' })
  externalAccountRef!: string | null;

  @Column({ type: 'timestamptz', nullable: true, name: 'price_updated_at' })
  priceUpdatedAt!: Date | null;

  @Column({ type: 'jsonb', nullable: true })
  metadata!: Record<string, unknown> | null;

  @Column({ type: 'text', nullable: true })
  notes!: string | null;
}

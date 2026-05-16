import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  Unique,
} from 'typeorm';
import { BaseEntity } from '../common/base.entity';
import { MoneyColumn } from '../common/money';
import { Account } from './account.entity';

@Entity({ name: 'account_balance_snapshots' })
@Unique('uq_account_balance_snapshots__account_id_snapshot_date', ['accountId', 'snapshotDate'])
@Index(['accountId', 'snapshotDate'])
export class AccountBalanceSnapshot extends BaseEntity {
  @Column({ type: 'uuid', name: 'account_id' })
  accountId!: string;

  @ManyToOne(() => Account, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'account_id' })
  account!: Account;

  @Column({ type: 'date', name: 'snapshot_date' })
  snapshotDate!: Date;

  @MoneyColumn()
  balance!: number;

  @Column({ type: 'boolean', default: true, name: 'is_manual_entry' })
  isManualEntry!: boolean;

  @Column({ type: 'text', nullable: true })
  notes!: string | null;

  @Column({ type: 'uuid', nullable: true, name: 'recorded_by_user_id' })
  recordedByUserId!: string | null;
}

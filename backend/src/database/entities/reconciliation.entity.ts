import { Check, Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { SoftDeletableEntity } from '../common/base.entity';
import { MoneyColumn } from '../common/money';
import { ReconciliationStatus } from './enums';
import { Account } from './account.entity';
import { User } from './user.entity';

@Entity({ name: 'reconciliations' })
@Index(['userId', 'createdAt'])
@Index(['accountId'])
@Check(`"statement_balance" >= 0`)
export class Reconciliation extends SoftDeletableEntity {
  @Column({ type: 'uuid', name: 'user_id' })
  userId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ type: 'uuid', name: 'account_id' })
  accountId!: string;

  @ManyToOne(() => Account, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'account_id' })
  account!: Account;

  @Column({ type: 'date', name: 'statement_date' })
  statementDate!: Date;

  @MoneyColumn({ name: 'statement_balance', comment: 'Closing balance per bank statement' })
  statementBalance!: number;

  @Column({
    type: 'varchar',
    length: 3,
    default: 'USD',
    name: 'currency',
  })
  currency!: string;

  @Column({
    type: 'enum',
    enum: ReconciliationStatus,
    default: ReconciliationStatus.IN_PROGRESS,
    enumName: 'reconciliation_status',
  })
  status!: ReconciliationStatus;

  @Column({ type: 'text', nullable: true })
  notes!: string | null;

  @Column({ type: 'timestamptz', nullable: true, name: 'completed_at' })
  completedAt!: Date | null;
}

import { Column, Entity, Index, JoinColumn, ManyToOne, Unique } from 'typeorm';
import { BaseEntity } from '../common/base.entity';
import { ReconciliationMatchConfidence } from './enums';
import { Reconciliation } from './reconciliation.entity';
import { Transaction } from './transaction.entity';

@Entity({ name: 'reconciliation_lines' })
@Index(['reconciliationId'])
@Unique(['reconciliationId', 'transactionId'])
export class ReconciliationLine extends BaseEntity {
  @Column({ type: 'uuid', name: 'reconciliation_id' })
  reconciliationId!: string;

  @ManyToOne(() => Reconciliation, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'reconciliation_id' })
  reconciliation!: Reconciliation;

  @Column({ type: 'uuid', name: 'transaction_id' })
  transactionId!: string;

  @ManyToOne(() => Transaction, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'transaction_id' })
  transaction!: Transaction;

  @Column({ type: 'boolean', default: false, name: 'is_cleared' })
  isCleared!: boolean;

  @Column({
    type: 'enum',
    enum: ReconciliationMatchConfidence,
    nullable: true,
    enumName: 'reconciliation_match_confidence',
    name: 'match_confidence',
  })
  matchConfidence!: ReconciliationMatchConfidence | null;

  @Column({ type: 'text', nullable: true })
  notes!: string | null;
}

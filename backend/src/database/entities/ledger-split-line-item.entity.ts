import { Check, Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../common/base.entity';
import { MoneyColumn } from '../common/money';
import { LedgerEntrySplit } from './ledger-entry-split.entity';
import { TransactionLineItem } from './transaction-line-item.entity';

@Entity({ name: 'ledger_split_line_items' })
@Index('uq_ledger_split_line_items__split_id_line_item_id', ['splitId', 'lineItemId'], {
  unique: true,
})
@Check(`"share_amount" >= 0`)
export class LedgerSplitLineItem extends BaseEntity {
  @Column({ type: 'uuid', name: 'split_id' })
  splitId!: string;

  @ManyToOne(() => LedgerEntrySplit, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'split_id' })
  split!: LedgerEntrySplit;

  @Column({ type: 'uuid', name: 'line_item_id' })
  lineItemId!: string;

  @ManyToOne(() => TransactionLineItem, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'line_item_id' })
  lineItem!: TransactionLineItem;

  @MoneyColumn({ comment: "This member's share of this line item" })
  shareAmount!: number;
}

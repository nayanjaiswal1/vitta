import { Check, Column, Entity, Index, JoinColumn, ManyToOne, OneToMany } from 'typeorm';
import { BaseEntity } from '../common/base.entity';
import { MoneyColumn } from '../common/money';
import { LedgerEntry } from './ledger-entry.entity';
import { LedgerGroupMember } from './ledger-group-member.entity';
import { LedgerSplitLineItem } from './ledger-split-line-item.entity';

@Entity({ name: 'ledger_entry_splits' })
@Index('uq_ledger_entry_splits__entry_id_member_id', ['entryId', 'memberId'], {
  unique: true,
})
@Check(`"share_amount" >= 0`)
export class LedgerEntrySplit extends BaseEntity {
  @Column({ type: 'uuid', name: 'entry_id' })
  entryId!: string;

  @ManyToOne(() => LedgerEntry, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'entry_id' })
  entry!: LedgerEntry;

  @Column({ type: 'uuid', name: 'member_id' })
  memberId!: string;

  @ManyToOne(() => LedgerGroupMember, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'member_id' })
  member!: LedgerGroupMember;

  @MoneyColumn({ comment: 'This member’s share of the entry amount' })
  shareAmount!: number;

  @Column({ type: 'numeric', precision: 10, scale: 4, nullable: true, name: 'share_units' })
  shareUnits!: string | null;

  @OneToMany(() => LedgerSplitLineItem, (li) => li.split)
  lineItems!: LedgerSplitLineItem[];
}

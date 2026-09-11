import { BaseEntity } from '../common/base.entity';
import { LedgerEntrySplit } from './ledger-entry-split.entity';
import { TransactionLineItem } from './transaction-line-item.entity';
export declare class LedgerSplitLineItem extends BaseEntity {
    splitId: string;
    split: LedgerEntrySplit;
    lineItemId: string;
    lineItem: TransactionLineItem;
    shareAmount: number;
}

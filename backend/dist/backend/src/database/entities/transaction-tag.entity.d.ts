import { Tag } from './tag.entity';
import { Transaction } from './transaction.entity';
export declare class TransactionTag {
    transactionId: string;
    transaction: Transaction;
    tagId: string;
    tag: Tag;
    createdAt: Date;
}

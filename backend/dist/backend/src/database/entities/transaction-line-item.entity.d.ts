import { BaseEntity } from '../common/base.entity';
import { Category } from './category.entity';
import { Transaction } from './transaction.entity';
export declare class TransactionLineItem extends BaseEntity {
    transactionId: string;
    transaction: Transaction;
    categoryId: string | null;
    category: Category | null;
    description: string;
    amount: number;
    quantity: string;
    sortOrder: number;
}

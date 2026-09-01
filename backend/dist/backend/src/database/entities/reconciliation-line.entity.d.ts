import { BaseEntity } from '../common/base.entity';
import { ReconciliationMatchConfidence } from './enums';
import { Reconciliation } from './reconciliation.entity';
import { Transaction } from './transaction.entity';
export declare class ReconciliationLine extends BaseEntity {
    reconciliationId: string;
    reconciliation: Reconciliation;
    transactionId: string;
    transaction: Transaction;
    isCleared: boolean;
    matchConfidence: ReconciliationMatchConfidence | null;
    notes: string | null;
}

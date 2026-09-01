import { SoftDeletableEntity } from '../common/base.entity';
import { ReconciliationStatus } from './enums';
import { Account } from './account.entity';
import { User } from './user.entity';
export declare class Reconciliation extends SoftDeletableEntity {
    userId: string;
    user: User;
    accountId: string;
    account: Account;
    statementDate: Date;
    statementBalance: number;
    currency: string;
    status: ReconciliationStatus;
    notes: string | null;
    completedAt: Date | null;
}

import { BaseEntity } from '../common/base.entity';
import { Account } from './account.entity';
export declare class AccountBalanceSnapshot extends BaseEntity {
    accountId: string;
    account: Account;
    snapshotDate: Date;
    balance: number;
    isManualEntry: boolean;
    notes: string | null;
    recordedByUserId: string | null;
}

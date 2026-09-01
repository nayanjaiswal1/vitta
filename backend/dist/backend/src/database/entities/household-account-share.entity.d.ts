import { BaseEntity } from '../common/base.entity';
import { Account } from './account.entity';
import { Household } from './household.entity';
export declare class HouseholdAccountShare extends BaseEntity {
    householdId: string;
    household: Household;
    accountId: string;
    account: Account;
    isShared: boolean;
    visibleTo: string[];
    hiddenFrom: string[];
}

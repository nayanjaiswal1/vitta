import { Household } from './household.entity';
import { Account } from '@modules/accounts/entities/account.entity';
import { User } from '@modules/auth/entities/user.entity';
export declare enum AccountSharingType {
    FULLY_SHARED = "FULLY_SHARED",
    PERSONAL = "PERSONAL",
    RESTRICTED = "RESTRICTED"
}
export declare class HouseholdAccount {
    id: string;
    householdId: string;
    household: Household;
    accountId: string;
    account: Account;
    sharingType: AccountSharingType;
    ownedBy: string | null;
    owner: User | null;
    visibleTo: string[];
    hiddenFrom: string[];
    displayNameOverride: string | null;
    includeInHouseholdTotals: boolean;
    addedBy: string;
    addedByUser: User;
    addedAt: Date;
    removedAt: Date | null;
}

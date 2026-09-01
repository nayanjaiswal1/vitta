import { Household } from './household.entity';
import { User } from '@modules/auth/entities/user.entity';
import { Category } from '@database/entities/category.entity';
import { Account } from '@modules/accounts/entities/account.entity';
export declare enum LimitPeriod {
    DAILY = "DAILY",
    WEEKLY = "WEEKLY",
    MONTHLY = "MONTHLY",
    CUSTOM = "CUSTOM"
}
export declare enum LimitType {
    HARD = "HARD",
    SOFT = "SOFT",
    ALERT_ONLY = "ALERT_ONLY"
}
export declare class SpendingLimit {
    id: string;
    householdId: string;
    household: Household;
    memberId: string | null;
    member: User | null;
    categoryId: string | null;
    category: Category | null;
    accountId: string | null;
    account: Account | null;
    amount: number;
    period: LimitPeriod;
    resetDay: number | null;
    type: LimitType;
    notifyAt: number[];
    isActive: boolean;
    startDate: Date;
    endDate: Date | null;
    createdBy: string;
    creator: User;
    createdAt: Date;
    updatedAt: Date;
    version: number;
}

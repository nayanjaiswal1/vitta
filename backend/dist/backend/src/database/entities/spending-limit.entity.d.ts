import { VersionedSoftDeletableEntity } from '../common/base.entity';
import { Account } from './account.entity';
import { Category } from './category.entity';
import { SpendingLimitKind, SpendingLimitPeriod } from './enums';
import { Household } from './household.entity';
import { User } from './user.entity';
export declare class SpendingLimit extends VersionedSoftDeletableEntity {
    householdId: string;
    household: Household;
    amount: number;
    currency: string;
    period: SpendingLimitPeriod;
    kind: SpendingLimitKind;
    resetDay: number | null;
    notifyAtPercents: number[];
    createdByUserId: string;
    createdByUser: User;
    categoryId: string | null;
    category: Category | null;
    accountId: string | null;
    account: Account | null;
    memberUserId: string | null;
    memberUser: User | null;
    startDate: Date;
    endDate: Date | null;
    isActive: boolean;
}

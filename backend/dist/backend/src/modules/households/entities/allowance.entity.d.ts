import { Household } from './household.entity';
import { User } from '@modules/auth/entities/user.entity';
import { Account } from '@modules/accounts/entities/account.entity';
export declare enum AllowanceFrequency {
    DAILY = "DAILY",
    WEEKLY = "WEEKLY",
    BIWEEKLY = "BIWEEKLY",
    MONTHLY = "MONTHLY"
}
export declare class Allowance {
    id: string;
    householdId: string;
    household: Household;
    memberId: string;
    member: User;
    amount: number;
    frequency: AllowanceFrequency;
    nextPaymentDate: Date;
    lastPaymentDate: Date | null;
    isActive: boolean;
    startDate: Date;
    endDate: Date | null;
    payoutAccountId: string | null;
    payoutAccount: Account | null;
    autoCreate: boolean;
    description: string | null;
    createdBy: string;
    creator: User;
    createdAt: Date;
}

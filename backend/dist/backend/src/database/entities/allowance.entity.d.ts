import { SoftDeletableEntity } from '../common/base.entity';
import { Account } from './account.entity';
import { AllowanceFrequency } from './enums';
import { Household } from './household.entity';
import { User } from './user.entity';
export declare class Allowance extends SoftDeletableEntity {
    householdId: string;
    household: Household;
    memberUserId: string;
    memberUser: User;
    amount: number;
    currency: string;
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
    createdByUserId: string;
    createdByUser: User;
}

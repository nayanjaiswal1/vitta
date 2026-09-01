import { RecurrencePeriod } from '@database/entities';
declare const GroupBudgetPeriod: typeof RecurrencePeriod;
type GroupBudgetPeriod = RecurrencePeriod;
export declare class CreateGroupBudgetDto {
    name: string;
    description?: string;
    amount: number;
    period: GroupBudgetPeriod;
    startDate: string;
    endDate?: string;
    categoryId?: string;
    notifyWhenExceeded?: boolean;
    warningThreshold?: number;
}
export declare class UpdateGroupBudgetDto {
    name?: string;
    description?: string;
    amount?: number;
    period?: GroupBudgetPeriod;
    endDate?: string;
    categoryId?: string;
    isActive?: boolean;
    notifyWhenExceeded?: boolean;
    warningThreshold?: number;
}
export {};

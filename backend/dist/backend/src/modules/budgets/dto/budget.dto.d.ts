import { RecurrencePeriod, BudgetScope } from '@database/entities';
declare const BudgetPeriod: typeof RecurrencePeriod;
type BudgetPeriod = RecurrencePeriod;
export declare class CreateBudgetDto {
    name: string;
    amount: number;
    period: BudgetPeriod;
    type: BudgetScope;
    startDate: string;
    endDate: string;
    currency?: string;
    categoryId?: string;
    tagId?: string;
    accountId?: string;
    groupId?: string;
    alertEnabled?: boolean;
    alertThreshold?: number;
    notes?: string;
    idempotencyKey?: string;
}
export declare class UpdateBudgetDto {
    name?: string;
    amount?: number;
    isActive?: boolean;
    alertEnabled?: boolean;
    alertThreshold?: number;
    notes?: string;
}
export {};

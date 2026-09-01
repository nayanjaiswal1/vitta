import { LedgerSplitType, RecurrenceStatus } from '@database/entities';
declare const SplitType: typeof LedgerSplitType;
type SplitType = LedgerSplitType;
type RecurrenceFrequency = string;
declare const RecurrenceFrequency: any;
export declare class CreateRecurringGroupTransactionDto {
    description: string;
    amount: number;
    paidBy: string;
    splitType: SplitType;
    splits: Record<string, number>;
    notes?: string;
    categoryId?: string;
    frequency: RecurrenceFrequency;
    startDate: string;
    endDate?: string;
    maxOccurrences?: number;
}
export declare class UpdateRecurringGroupTransactionDto {
    description?: string;
    amount?: number;
    paidBy?: string;
    splitType?: SplitType;
    splits?: Record<string, number>;
    notes?: string;
    categoryId?: string;
    frequency?: RecurrenceFrequency;
    endDate?: string;
    maxOccurrences?: number;
    status?: RecurrenceStatus;
}
export {};

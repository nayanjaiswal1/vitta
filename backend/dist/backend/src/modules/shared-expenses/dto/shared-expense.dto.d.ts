import { LedgerSplitType } from '@database/entities';
type SharedExpenseType = string;
declare const SharedExpenseType: any;
type DebtDirection = string;
declare const DebtDirection: {
    readonly LEND: "lend";
    readonly BORROW: "borrow";
};
type SharedExpenseSplitType = string;
declare const SharedExpenseSplitType: typeof LedgerSplitType;
export declare class CreatePersonalDebtDto {
    description: string;
    amount: number;
    date: string;
    otherPersonName: string;
    otherPersonEmail?: string;
    otherPersonPhone?: string;
    debtDirection: DebtDirection;
    currency?: string;
    notes?: string;
    categoryId?: string;
}
export declare class CreateGroupExpenseDto {
    name: string;
    description?: string;
    type: SharedExpenseType;
    icon?: string;
    color?: string;
    currency?: string;
    participantUserIds?: string[];
    participantEmails?: string[];
}
export declare class AddTransactionDto {
    description: string;
    amount: number;
    date: string;
    paidBy: string;
    splitType: SharedExpenseSplitType;
    splits?: Record<string, number>;
    notes?: string;
    categoryId?: string;
}
export declare class UpdateSharedExpenseGroupDto {
    name?: string;
    description?: string;
    icon?: string;
    color?: string;
    isActive?: boolean;
}
export declare class RecordPaymentDto {
    amount: number;
    date: string;
    notes?: string;
}
export {};

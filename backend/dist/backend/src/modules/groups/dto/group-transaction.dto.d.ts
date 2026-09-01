import { LedgerSplitType } from '@database/entities';
declare const SplitType: typeof LedgerSplitType;
type SplitType = LedgerSplitType;
export declare class CreateGroupTransactionDto {
    description: string;
    amount: number;
    date: string;
    paidBy: string;
    splitType: SplitType;
    splits: Record<string, number>;
    notes?: string;
    attachments?: string[];
    categoryId?: string;
}
export declare class UpdateGroupTransactionDto {
    description?: string;
    amount?: number;
    date?: string;
    splits?: Record<string, number>;
    notes?: string;
    isSettlement?: boolean;
}
export declare class SettleUpDto {
    fromUserId: string;
    toUserId: string;
    amount: number;
    date?: string;
    notes?: string;
}
export {};

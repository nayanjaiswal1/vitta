import { TransactionSource } from '@database/entities';
export declare enum TransactionType {
    INCOME = "income",
    EXPENSE = "expense",
    TRANSFER = "transfer"
}
export declare enum TransactionStatus {
    DRAFT = "draft",
    PENDING_REVIEW = "pending_review",
    CONFIRMED = "confirmed",
    SETTLED = "settled",
    CANCELLED = "cancelled"
}
export declare enum TransactionScope {
    PERSONAL = "personal",
    SHARED = "shared",
    GROUP = "group",
    FAMILY = "family",
    LEND = "lend",
    BORROW = "borrow"
}
export declare class TransactionLineItemDto {
    amount: number;
    categoryId?: string;
    description: string;
}
export declare class CreateTransactionDto {
    type: TransactionType;
    amount: number;
    description: string;
    date: Date;
    accountId: string;
    categoryId?: string;
    currency?: string;
    notes?: string;
    location?: string;
    tagIds?: string[];
    metadata?: Record<string, any>;
    status?: TransactionStatus;
    scope?: TransactionScope;
    reviewRequired?: boolean;
    reviewNotes?: string;
    lineItems?: TransactionLineItemDto[];
    sourceType?: TransactionSource;
    sourceId?: string | null;
    idempotencyKey?: string;
    aiDisplayName?: string;
    aiIconKey?: string;
}
export declare class UpdateTransactionDto {
    version?: number;
    type?: TransactionType;
    amount?: number;
    description?: string;
    date?: Date;
    accountId?: string;
    categoryId?: string | null;
    lineItems?: TransactionLineItemDto[];
    currency?: string;
    notes?: string;
    location?: string;
    tagIds?: string[];
    metadata?: Record<string, any>;
    status?: TransactionStatus;
    scope?: TransactionScope;
    reviewRequired?: boolean;
    reviewNotes?: string | null;
    sourceType?: TransactionSource;
    sourceId?: string | null;
}
export declare class GetStatsDto {
    startDate: string;
    endDate: string;
}
export interface TransactionFilters {
    startDate?: string;
    endDate?: string;
    type?: TransactionType;
    categoryId?: string;
    accountId?: string;
    statementId?: string;
    source?: TransactionSource | string;
    hideSelfTransfers?: boolean | string;
    limit?: number;
    offset?: number;
    search?: string;
    sortBy?: string;
    sortOrder?: 'ASC' | 'DESC';
}

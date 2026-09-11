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
export declare enum PaymentMode {
    CASH = "cash",
    CREDIT_CARD = "credit_card",
    DEBIT_CARD = "debit_card",
    BANK_TRANSFER = "bank_transfer",
    UPI = "upi",
    WALLET = "wallet",
    NET_BANKING = "net_banking",
    AUTO_DEBIT = "auto_debit",
    CHEQUE = "cheque",
    BNPL = "bnpl",
    CRYPTO = "crypto",
    OTHER = "other"
}
export declare class CreateTransactionDto {
    type: TransactionType;
    amount: number;
    description: string;
    date: Date;
    accountId: string;
    categoryId?: string;
    notes?: string;
    location?: string;
    tagIds?: string[];
    metadata?: Record<string, any>;
    status?: TransactionStatus;
    scope?: TransactionScope;
    paymentMode?: PaymentMode;
    reviewRequired?: boolean;
    reviewNotes?: string;
    lineItems?: {
        amount: number;
        categoryId?: string;
        description?: string;
    }[];
    sourceType?: TransactionSource;
    sourceId?: string;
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
    notes?: string;
    location?: string;
    tagIds?: string[];
    metadata?: Record<string, any>;
    status?: TransactionStatus;
    scope?: TransactionScope;
    paymentMode?: PaymentMode | null;
    reviewRequired?: boolean;
    reviewNotes?: string | null;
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

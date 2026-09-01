export declare enum TransactionType {
    INCOME = "income",
    EXPENSE = "expense"
}
export declare class ExportTransactionsDto {
    startDate?: string;
    endDate?: string;
    categoryIds?: string[];
    tagIds?: string[];
    accountIds?: string[];
    type?: TransactionType;
    search?: string;
    minAmount?: number;
    maxAmount?: number;
}

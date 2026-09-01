export declare class BulkImportTransactionDto {
    date: string;
    description: string;
    amount: number;
    type: 'debit' | 'credit';
    balance?: number;
    reference?: string;
    category?: string;
    editedDescription?: string;
    editedAmount?: number;
    editedDate?: string;
    editedType?: 'debit' | 'credit';
    transactionType?: 'income' | 'expense' | 'transfer' | 'lend' | 'borrow';
    categoryId?: string;
    transferToAccountId?: string;
    tags?: string[];
    notes?: string;
    skip?: boolean;
    isSelfTransfer?: boolean;
    linkedTransactionIndex?: number;
    lendBorrowId?: string;
    groupTransactionId?: string;
}
export declare class BulkImportTransactionsDto {
    accountId: string;
    importLogId: string;
    transactions: BulkImportTransactionDto[];
    createStatementTag?: boolean;
    statementTagName?: string;
}

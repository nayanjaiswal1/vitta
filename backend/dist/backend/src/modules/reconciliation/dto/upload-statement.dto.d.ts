export declare class StatementTransactionDto {
    amount: number;
    date: string;
    description: string;
    referenceNumber?: string;
}
export declare class UploadStatementDto {
    transactions: StatementTransactionDto[];
    statementPassword?: string;
    rememberPassword?: string;
}

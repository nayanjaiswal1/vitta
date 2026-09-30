export declare const MAX_STATEMENT_ROWS = 5000;
export type StatementTxType = 'income' | 'expense';
export interface StatementAccountRef {
    name?: string;
    accountNumberLast4?: string;
    bankName?: string;
}
export interface StatementTx {
    row: number;
    date: string;
    description: string;
    amount: number;
    type: StatementTxType;
    referenceNumber?: string;
}
export interface ParsedStatement {
    account: StatementAccountRef;
    transactions: StatementTx[];
    errors: RowError[];
}
export interface RowError {
    row: number;
    message: string;
}
export declare class StatementFormatError extends Error {
}
export declare const SHEET_COLUMNS: readonly ["account_name", "account_last4", "bank_name", "date", "description", "amount", "type", "reference"];
export declare const JSON_TEMPLATE: {
    statements: {
        account: {
            name: string;
            accountNumberLast4: string;
            bankName: string;
        };
        transactions: ({
            date: string;
            description: string;
            amount: number;
            type: string;
            referenceNumber: string;
        } | {
            date: string;
            description: string;
            amount: number;
            type: string;
            referenceNumber?: undefined;
        })[];
    }[];
};
export declare function buildTemplateWorkbook(): Buffer;
export declare function buildPrompt(accounts: {
    name: string;
    accountNumberLast4?: string | null;
    bankName?: string | null;
}[]): string;
export declare function parseStatementFile(buffer: Buffer, fileName: string): ParsedStatement[];
export declare function parseDate(value: unknown): string | null;

import { StatementTx } from './statement-format';
export interface AppTx {
    id: string;
    date: string;
    description: string;
    amount: number;
    type: 'income' | 'expense' | 'transfer';
    referenceNumber: string | null;
}
export interface StatementMatch {
    tx: StatementTx;
    match: AppTx | null;
}
export interface MatchResult {
    lines: StatementMatch[];
    onlyInApp: AppTx[];
}
export declare const MATCH_WINDOW_DAYS = 3;
export declare function matchStatement(statement: StatementTx[], app: AppTx[]): MatchResult;

export interface ParsedTransaction {
    date: string;
    description: string;
    amount: number;
    type: 'debit' | 'credit';
    balance?: number;
    reference?: string;
    category?: string;
    transactionType?: 'expense' | 'income' | 'transfer' | 'lend' | 'borrow';
}
export interface BankStatementParseResult {
    transactions: ParsedTransaction[];
    openingBalance?: number;
    closingBalance?: number;
    accountNumber?: string;
    bankName?: string;
    statementPeriod?: {
        from: string;
        to: string;
    };
    confidence: number;
    method: 'regex' | 'ai' | 'hybrid';
    parserNotes?: string[];
}
export declare class BankStatementRegexParserService {
    private readonly logger;
    parseStatement(pdfText: string, tables?: any[]): Promise<BankStatementParseResult>;
    private extractTransactions;
    private extractFromTables;
    private findColumnIndex;
    private extractAccountNumber;
    private detectBankName;
    private extractStatementPeriod;
    private extractBalances;
    private parseAmount;
    private normalizeDate;
    private removeDuplicates;
    private sortByDate;
    private calculateConfidence;
}

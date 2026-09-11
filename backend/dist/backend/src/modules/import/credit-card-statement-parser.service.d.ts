import { StatementTable } from './pdf-table-extractor.util';
import { ParsedTransaction } from './bank-statement-regex-parser.service';
export interface CreditCardParseResult {
    transactions: ParsedTransaction[];
    cardNumber?: string;
    issuer?: string;
    statementPeriod?: {
        from: string;
        to: string;
    };
    totalAmountDue?: number;
    minimumAmountDue?: number;
    paymentDueDate?: string;
    confidence: number;
    parserNotes?: string[];
}
export declare class CreditCardStatementParserService {
    private readonly logger;
    parseStatement(text: string, tables?: StatementTable[]): CreditCardParseResult;
    supportsScore(text: string): number;
    private extractTransactions;
    private extractCardNumber;
    private detectIssuer;
    private extractStatementPeriod;
    private extractLabeledAmount;
    private extractPaymentDueDate;
    private parseAmount;
    private calculateConfidence;
}

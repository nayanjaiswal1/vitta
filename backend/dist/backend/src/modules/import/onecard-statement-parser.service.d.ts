import { StatementTable } from './pdf-table-extractor.util';
import { CreditCardParseResult } from './credit-card-statement-parser.service';
export declare class OneCardStatementParserService {
    private readonly logger;
    parseStatement(text: string, tables?: StatementTable[]): CreditCardParseResult;
    supportsScore(text: string): number;
    private extractTransactions;
    private classifyMiddleCells;
    private calculateConfidence;
}

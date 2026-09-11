import { CreditCardStatementParserService } from '../credit-card-statement-parser.service';
import { StatementParserPlugin } from './statement-parser-plugin.interface';
import { NormalizedStatementDocument, StatementParserPluginResult } from './statement-parsing.types';
export declare class CreditCardStatementParserPlugin implements StatementParserPlugin {
    private readonly creditCardParser;
    readonly id = "credit-card";
    readonly version = "1.0.0";
    constructor(creditCardParser: CreditCardStatementParserService);
    supports(document: NormalizedStatementDocument): number;
    parse(document: NormalizedStatementDocument): Promise<StatementParserPluginResult>;
}

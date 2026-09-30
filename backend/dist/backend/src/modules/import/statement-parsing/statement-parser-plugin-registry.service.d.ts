import { StatementParserPlugin } from './statement-parser-plugin.interface';
import { RegexStatementParserPlugin } from './regex-statement-parser.plugin';
import { TableStatementParserPlugin } from './table-statement-parser.plugin';
import { CreditCardStatementParserPlugin } from './credit-card-statement-parser.plugin';
import { OneCardStatementParserPlugin } from './onecard-statement-parser.plugin';
import { NormalizedStatementDocument } from './statement-parsing.types';
export declare class StatementParserPluginRegistryService {
    private readonly plugins;
    constructor(regexPlugin: RegexStatementParserPlugin, tablePlugin: TableStatementParserPlugin, creditCardPlugin: CreditCardStatementParserPlugin, oneCardPlugin: OneCardStatementParserPlugin);
    rank(document: NormalizedStatementDocument): Promise<StatementParserPlugin[]>;
}

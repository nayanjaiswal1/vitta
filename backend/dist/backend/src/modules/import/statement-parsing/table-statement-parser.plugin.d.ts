import { BankStatementRegexParserService } from '../bank-statement-regex-parser.service';
import { StatementParserPlugin } from './statement-parser-plugin.interface';
import { NormalizedStatementDocument, StatementParserPluginResult } from './statement-parsing.types';
export declare class TableStatementParserPlugin implements StatementParserPlugin {
    private readonly regexParser;
    readonly id = "table-layout";
    readonly version = "1.0.0";
    constructor(regexParser: BankStatementRegexParserService);
    supports(document: NormalizedStatementDocument): number;
    parse(document: NormalizedStatementDocument): Promise<StatementParserPluginResult>;
}

import { OneCardStatementParserService } from '../onecard-statement-parser.service';
import { StatementParserPlugin } from './statement-parser-plugin.interface';
import { NormalizedStatementDocument, StatementParserPluginResult } from './statement-parsing.types';
export declare class OneCardStatementParserPlugin implements StatementParserPlugin {
    private readonly oneCardParser;
    readonly id = "onecard";
    readonly version = "1.0.0";
    constructor(oneCardParser: OneCardStatementParserService);
    supports(document: NormalizedStatementDocument): number;
    parse(document: NormalizedStatementDocument): Promise<StatementParserPluginResult>;
}

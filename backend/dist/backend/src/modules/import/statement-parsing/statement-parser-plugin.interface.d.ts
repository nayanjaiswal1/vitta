import { NormalizedStatementDocument, StatementParserPluginResult } from './statement-parsing.types';
export interface StatementParserPlugin {
    readonly id: string;
    readonly version: string;
    supports(document: NormalizedStatementDocument): number | Promise<number>;
    parse(document: NormalizedStatementDocument): Promise<StatementParserPluginResult>;
}

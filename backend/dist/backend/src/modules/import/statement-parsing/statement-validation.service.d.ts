import { NormalizedStatementDocument, StatementParserPluginResult, StatementValidationResult } from './statement-parsing.types';
export declare class StatementValidationService {
    validate(document: NormalizedStatementDocument, result: StatementParserPluginResult): StatementValidationResult;
    private getGarbledCharacterRatio;
    private hasCurrencyMismatch;
    private checkBalanceConsistency;
}

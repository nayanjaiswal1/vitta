import { BankStatementAiParserService } from '../bank-statement-ai-parser.service';
import { StatementAiProvider } from './statement-ai-provider.interface';
import { NormalizedStatementDocument, StatementAiExtractionResult } from './statement-parsing.types';
export declare class GeminiStatementAiProvider implements StatementAiProvider {
    private readonly aiParser;
    readonly name: "gemini";
    constructor(aiParser: BankStatementAiParserService);
    isAvailable(): boolean;
    extract(document: NormalizedStatementDocument): Promise<StatementAiExtractionResult>;
}

import { ConfigService } from '@nestjs/config';
import { StatementAiProvider } from './statement-ai-provider.interface';
import { NormalizedStatementDocument, StatementAiExtractionResult } from './statement-parsing.types';
export declare class AnthropicStatementAiProvider implements StatementAiProvider {
    private readonly configService;
    readonly name: "anthropic";
    private readonly apiKey?;
    private readonly model;
    private readonly logger;
    constructor(configService: ConfigService);
    isAvailable(): boolean;
    extract(document: NormalizedStatementDocument): Promise<StatementAiExtractionResult>;
    private mapTransactions;
}

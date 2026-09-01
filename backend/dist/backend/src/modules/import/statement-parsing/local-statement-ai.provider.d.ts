import { ConfigService } from '@nestjs/config';
import { StatementAiProvider } from './statement-ai-provider.interface';
import { NormalizedStatementDocument, StatementAiExtractionResult } from './statement-parsing.types';
export declare class LocalStatementAiProvider implements StatementAiProvider {
    private readonly configService;
    readonly name: "local";
    private readonly endpoint?;
    private readonly model;
    private readonly logger;
    constructor(configService: ConfigService);
    isAvailable(): boolean;
    extract(document: NormalizedStatementDocument): Promise<StatementAiExtractionResult>;
    private mapTransactions;
}

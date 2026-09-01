import { StatementParserPluginRegistryService } from './statement-parser-plugin-registry.service';
import { StatementValidationService } from './statement-validation.service';
import { StatementDeduplicationService } from './statement-deduplication.service';
import { StatementAiGatewayService } from './statement-ai-gateway.service';
import { NormalizedStatementDocument, StatementAiProviderName, StatementPipelineMode, StatementPipelineResult } from './statement-parsing.types';
export declare class StatementParsingPipelineService {
    private readonly pluginRegistry;
    private readonly validationService;
    private readonly deduplicationService;
    private readonly aiGateway;
    constructor(pluginRegistry: StatementParserPluginRegistryService, validationService: StatementValidationService, deduplicationService: StatementDeduplicationService, aiGateway: StatementAiGatewayService);
    parse(document: NormalizedStatementDocument, mode?: StatementPipelineMode, preferredAiProvider?: StatementAiProviderName): Promise<StatementPipelineResult>;
    private runDeterministic;
    private chooseResult;
    private mergeResults;
    private finalize;
    private emptyResult;
    private getOptionalNumber;
}

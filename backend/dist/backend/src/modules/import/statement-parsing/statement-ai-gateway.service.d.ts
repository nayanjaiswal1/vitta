import { AnthropicStatementAiProvider } from './anthropic-statement-ai.provider';
import { GeminiStatementAiProvider } from './gemini-statement-ai.provider';
import { LocalStatementAiProvider } from './local-statement-ai.provider';
import { OpenAiStatementAiProvider } from './openai-statement-ai.provider';
import { NormalizedStatementDocument, StatementAiExtractionResult, StatementAiProviderName } from './statement-parsing.types';
export declare class StatementAiGatewayService {
    private readonly logger;
    private readonly providers;
    private readonly cache;
    private readonly providerOrder;
    constructor(openAiProvider: OpenAiStatementAiProvider, anthropicProvider: AnthropicStatementAiProvider, localProvider: LocalStatementAiProvider, geminiProvider: GeminiStatementAiProvider);
    extractWithFallback(document: NormalizedStatementDocument, preferredProvider?: StatementAiProviderName): Promise<StatementAiExtractionResult | null>;
}

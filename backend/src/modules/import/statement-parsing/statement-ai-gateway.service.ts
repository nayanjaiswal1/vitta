import { Injectable, Logger } from '@nestjs/common';
import { StatementAiProvider } from './statement-ai-provider.interface';
import { AnthropicStatementAiProvider } from './anthropic-statement-ai.provider';
import { GeminiStatementAiProvider } from './gemini-statement-ai.provider';
import { LocalStatementAiProvider } from './local-statement-ai.provider';
import { OpenAiStatementAiProvider } from './openai-statement-ai.provider';
import {
  NormalizedStatementDocument,
  StatementAiExtractionResult,
  StatementAiProviderName,
} from './statement-parsing.types';

@Injectable()
export class StatementAiGatewayService {
  private readonly logger = new Logger(StatementAiGatewayService.name);
  private readonly providers: Record<StatementAiProviderName, StatementAiProvider>;
  private readonly cache = new Map<string, StatementAiExtractionResult>();
  private readonly providerOrder: StatementAiProviderName[];

  constructor(
    openAiProvider: OpenAiStatementAiProvider,
    anthropicProvider: AnthropicStatementAiProvider,
    localProvider: LocalStatementAiProvider,
    geminiProvider: GeminiStatementAiProvider,
  ) {
    this.providers = {
      openai: openAiProvider,
      anthropic: anthropicProvider,
      local: localProvider,
      gemini: geminiProvider,
    };
    this.providerOrder = (
      process.env.STATEMENT_AI_PROVIDER_ORDER || 'local,openai,anthropic,gemini'
    )
      .split(',')
      .map((provider) => provider.trim())
      .filter((provider): provider is StatementAiProviderName =>
        ['local', 'openai', 'anthropic', 'gemini'].includes(provider),
      );
  }

  async extractWithFallback(
    document: NormalizedStatementDocument,
    preferredProvider?: StatementAiProviderName,
  ): Promise<StatementAiExtractionResult | null> {
    const cacheKey = `${document.layoutFingerprint}:${document.extractedText.length}`;
    const cached = this.cache.get(cacheKey);

    if (cached) {
      return {
        ...cached,
        cacheHit: true,
      };
    }

    const providerOrder = preferredProvider
      ? [
          preferredProvider,
          ...this.providerOrder.filter((providerName) => providerName !== preferredProvider),
        ]
      : this.providerOrder;

    for (const providerName of providerOrder) {
      const provider = this.providers[providerName];
      if (!provider?.isAvailable()) {
        continue;
      }

      try {
        const result = await provider.extract(document);
        this.cache.set(cacheKey, result);
        return result;
      } catch (error) {
        this.logger.warn(
          `Statement AI provider ${providerName} failed: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }

    return null;
  }
}

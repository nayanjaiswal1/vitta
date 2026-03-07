import { Injectable } from '@nestjs/common';
import { StatementParserPluginRegistryService } from './statement-parser-plugin-registry.service';
import { StatementValidationService } from './statement-validation.service';
import { StatementDeduplicationService } from './statement-deduplication.service';
import { StatementAiGatewayService } from './statement-ai-gateway.service';
import {
  NormalizedStatementDocument,
  StatementAiExtractionResult,
  StatementAiProviderName,
  StatementParserPluginResult,
  StatementPipelineMode,
  StatementPipelineResult,
} from './statement-parsing.types';

@Injectable()
export class StatementParsingPipelineService {
  constructor(
    private readonly pluginRegistry: StatementParserPluginRegistryService,
    private readonly validationService: StatementValidationService,
    private readonly deduplicationService: StatementDeduplicationService,
    private readonly aiGateway: StatementAiGatewayService,
  ) {}

  async parse(
    document: NormalizedStatementDocument,
    mode: StatementPipelineMode = 'auto',
    preferredAiProvider?: StatementAiProviderName,
  ): Promise<StatementPipelineResult> {
    const deterministic = mode === 'ai-only' ? null : await this.runDeterministic(document);

    if (mode === 'deterministic-only') {
      return this.finalize(document, deterministic || this.emptyResult('deterministic-empty'));
    }

    const deterministicValidation = deterministic
      ? this.validationService.validate(document, deterministic)
      : null;
    const shouldRunAi =
      mode === 'ai-only' || !deterministic || deterministicValidation?.shouldEscalateToAi === true;

    if (!shouldRunAi) {
      return this.finalize(document, deterministic);
    }

    const aiResult = await this.aiGateway.extractWithFallback(document, preferredAiProvider);
    if (!aiResult) {
      return this.finalize(document, deterministic || this.emptyResult('ai-unavailable'));
    }

    const chosen = this.chooseResult(deterministic, aiResult);
    const merged =
      deterministic && aiResult ? this.mergeResults(deterministic, aiResult, chosen) : chosen;

    return this.finalize(document, merged, deterministic, aiResult);
  }

  private async runDeterministic(
    document: NormalizedStatementDocument,
  ): Promise<StatementParserPluginResult | null> {
    const plugins = await this.pluginRegistry.rank(document);
    let best: StatementParserPluginResult | null = null;

    for (const plugin of plugins) {
      const result = await plugin.parse(document);
      if (
        !best ||
        result.confidence > best.confidence ||
        result.transactions.length > best.transactions.length
      ) {
        best = result;
      }

      if (result.confidence >= 85 && result.coverage >= 0.85) {
        return result;
      }
    }

    return best;
  }

  private chooseResult(
    deterministic: StatementParserPluginResult | null,
    aiResult: StatementParserPluginResult,
  ): StatementParserPluginResult {
    if (!deterministic) {
      return aiResult;
    }

    if (aiResult.confidence >= deterministic.confidence + 10) {
      return aiResult;
    }

    if (aiResult.transactions.length >= deterministic.transactions.length * 1.25) {
      return aiResult;
    }

    return deterministic;
  }

  private mergeResults(
    deterministic: StatementParserPluginResult,
    aiResult: StatementParserPluginResult,
    chosen: StatementParserPluginResult,
  ): StatementParserPluginResult {
    const base = chosen === aiResult ? aiResult : deterministic;
    const secondary = chosen === aiResult ? deterministic : aiResult;
    const mergedTransactions = [...base.transactions];
    const existing = new Set(
      base.transactions.map(
        (transaction) =>
          `${transaction.date}|${transaction.description.toLowerCase().trim()}|${transaction.amount}|${transaction.type}`,
      ),
    );

    for (const transaction of secondary.transactions) {
      const signature = `${transaction.date}|${transaction.description.toLowerCase().trim()}|${transaction.amount}|${transaction.type}`;
      if (!existing.has(signature)) {
        mergedTransactions.push(transaction);
      }
    }

    return {
      ...base,
      transactions: mergedTransactions.sort(
        (left, right) => new Date(left.date).getTime() - new Date(right.date).getTime(),
      ),
      confidence: Math.max(base.confidence, secondary.confidence),
      coverage: Math.max(base.coverage, secondary.coverage),
      parserNotes: [
        ...(base.parserNotes || []),
        ...(secondary.parserNotes || []),
        'Merged deterministic and AI extraction results.',
      ],
    };
  }

  private finalize(
    document: NormalizedStatementDocument,
    selected: StatementParserPluginResult,
    deterministic?: StatementParserPluginResult | null,
    aiResult?: StatementAiExtractionResult | null,
  ): StatementPipelineResult {
    const deduped = this.deduplicationService.deduplicate(selected.transactions);
    const validation = this.validationService.validate(document, {
      ...selected,
      transactions: deduped.transactions,
    });

    const validationIssues = [...validation.issues];
    if (deduped.duplicatesRemoved > 0) {
      validationIssues.push({
        code: 'duplicate_transactions',
        severity: 'warning',
        message: `${deduped.duplicatesRemoved} duplicate transactions were removed.`,
      });
    }

    const usedHybrid =
      Boolean(aiResult) && Boolean(deterministic) && (deterministic?.transactions.length || 0) > 0;

    return {
      ...selected,
      transactions: deduped.transactions,
      confidence: validation.adjustedConfidence,
      method: usedHybrid ? 'hybrid' : aiResult ? 'ai' : 'regex',
      aiProvider: aiResult?.provider,
      fallbackUsed: Boolean(aiResult),
      tokensUsed: this.getOptionalNumber(selected, 'tokensUsed'),
      cost: this.getOptionalNumber(selected, 'cost'),
      comparisonData:
        deterministic || aiResult
          ? {
              deterministicConfidence: deterministic?.confidence,
              aiConfidence: aiResult?.confidence,
              methodChosen: aiResult ? (usedHybrid ? 'hybrid' : 'ai') : 'regex',
              reason: aiResult
                ? 'AI fallback executed due to low deterministic confidence or validation issues.'
                : 'Deterministic parser met confidence and validation thresholds.',
            }
          : undefined,
      validationIssues,
    };
  }

  private emptyResult(parserId: string): StatementParserPluginResult {
    return {
      parserId,
      parserVersion: '1.0.0',
      transactions: [],
      confidence: 0,
      coverage: 0,
      parserNotes: ['No statement data could be extracted.'],
    };
  }

  private getOptionalNumber(
    selected: StatementParserPluginResult,
    key: 'tokensUsed' | 'cost',
  ): number | undefined {
    const value = (
      selected as StatementParserPluginResult & {
        tokensUsed?: number;
        cost?: number;
      }
    )[key];

    return typeof value === 'number' ? value : undefined;
  }
}

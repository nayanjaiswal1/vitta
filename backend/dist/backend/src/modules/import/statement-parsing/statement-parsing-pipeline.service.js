"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.StatementParsingPipelineService = void 0;
const common_1 = require("@nestjs/common");
const statement_parser_plugin_registry_service_1 = require("./statement-parser-plugin-registry.service");
const statement_validation_service_1 = require("./statement-validation.service");
const statement_deduplication_service_1 = require("./statement-deduplication.service");
const statement_ai_gateway_service_1 = require("./statement-ai-gateway.service");
let StatementParsingPipelineService = class StatementParsingPipelineService {
    constructor(pluginRegistry, validationService, deduplicationService, aiGateway) {
        this.pluginRegistry = pluginRegistry;
        this.validationService = validationService;
        this.deduplicationService = deduplicationService;
        this.aiGateway = aiGateway;
    }
    async parse(document, mode = 'auto', preferredAiProvider) {
        const deterministic = mode === 'ai-only' ? null : await this.runDeterministic(document);
        if (mode === 'deterministic-only') {
            return this.finalize(document, deterministic || this.emptyResult('deterministic-empty'));
        }
        const deterministicValidation = deterministic
            ? this.validationService.validate(document, deterministic)
            : null;
        const shouldRunAi = mode === 'ai-only' || !deterministic || deterministicValidation?.shouldEscalateToAi === true;
        if (!shouldRunAi) {
            return this.finalize(document, deterministic);
        }
        const aiResult = await this.aiGateway.extractWithFallback(document, preferredAiProvider);
        if (!aiResult) {
            return this.finalize(document, deterministic || this.emptyResult('ai-unavailable'));
        }
        const chosen = this.chooseResult(deterministic, aiResult);
        const merged = deterministic && aiResult ? this.mergeResults(deterministic, aiResult, chosen) : chosen;
        return this.finalize(document, merged, deterministic, aiResult);
    }
    async runDeterministic(document) {
        const plugins = await this.pluginRegistry.rank(document);
        let best = null;
        for (const plugin of plugins) {
            const result = await plugin.parse(document);
            if (!best ||
                result.confidence > best.confidence ||
                result.transactions.length > best.transactions.length) {
                best = result;
            }
            if (result.confidence >= 85 && result.coverage >= 0.85) {
                return result;
            }
        }
        return best;
    }
    chooseResult(deterministic, aiResult) {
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
    mergeResults(deterministic, aiResult, chosen) {
        const base = chosen === aiResult ? aiResult : deterministic;
        const secondary = chosen === aiResult ? deterministic : aiResult;
        const mergedTransactions = [...base.transactions];
        const existing = new Set(base.transactions.map((transaction) => `${transaction.date}|${transaction.description.toLowerCase().trim()}|${transaction.amount}|${transaction.type}`));
        for (const transaction of secondary.transactions) {
            const signature = `${transaction.date}|${transaction.description.toLowerCase().trim()}|${transaction.amount}|${transaction.type}`;
            if (!existing.has(signature)) {
                mergedTransactions.push(transaction);
            }
        }
        return {
            ...base,
            transactions: mergedTransactions.sort((left, right) => new Date(left.date).getTime() - new Date(right.date).getTime()),
            confidence: Math.max(base.confidence, secondary.confidence),
            coverage: Math.max(base.coverage, secondary.coverage),
            parserNotes: [
                ...(base.parserNotes || []),
                ...(secondary.parserNotes || []),
                'Merged deterministic and AI extraction results.',
            ],
        };
    }
    finalize(document, selected, deterministic, aiResult) {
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
        const usedHybrid = Boolean(aiResult) && Boolean(deterministic) && (deterministic?.transactions.length || 0) > 0;
        return {
            ...selected,
            transactions: deduped.transactions,
            confidence: validation.adjustedConfidence,
            method: usedHybrid ? 'hybrid' : aiResult ? 'ai' : 'regex',
            aiProvider: aiResult?.provider,
            fallbackUsed: Boolean(aiResult),
            tokensUsed: this.getOptionalNumber(selected, 'tokensUsed'),
            cost: this.getOptionalNumber(selected, 'cost'),
            comparisonData: deterministic || aiResult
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
    emptyResult(parserId) {
        return {
            parserId,
            parserVersion: '1.0.0',
            transactions: [],
            confidence: 0,
            coverage: 0,
            parserNotes: ['No statement data could be extracted.'],
        };
    }
    getOptionalNumber(selected, key) {
        const value = selected[key];
        return typeof value === 'number' ? value : undefined;
    }
};
exports.StatementParsingPipelineService = StatementParsingPipelineService;
exports.StatementParsingPipelineService = StatementParsingPipelineService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [statement_parser_plugin_registry_service_1.StatementParserPluginRegistryService,
        statement_validation_service_1.StatementValidationService,
        statement_deduplication_service_1.StatementDeduplicationService,
        statement_ai_gateway_service_1.StatementAiGatewayService])
], StatementParsingPipelineService);
//# sourceMappingURL=statement-parsing-pipeline.service.js.map
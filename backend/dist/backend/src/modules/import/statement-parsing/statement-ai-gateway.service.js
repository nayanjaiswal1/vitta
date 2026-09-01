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
var StatementAiGatewayService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.StatementAiGatewayService = void 0;
const common_1 = require("@nestjs/common");
const anthropic_statement_ai_provider_1 = require("./anthropic-statement-ai.provider");
const gemini_statement_ai_provider_1 = require("./gemini-statement-ai.provider");
const local_statement_ai_provider_1 = require("./local-statement-ai.provider");
const openai_statement_ai_provider_1 = require("./openai-statement-ai.provider");
let StatementAiGatewayService = StatementAiGatewayService_1 = class StatementAiGatewayService {
    constructor(openAiProvider, anthropicProvider, localProvider, geminiProvider) {
        this.logger = new common_1.Logger(StatementAiGatewayService_1.name);
        this.cache = new Map();
        this.providers = {
            openai: openAiProvider,
            anthropic: anthropicProvider,
            local: localProvider,
            gemini: geminiProvider,
        };
        this.providerOrder = (process.env.STATEMENT_AI_PROVIDER_ORDER || 'local,openai,anthropic,gemini')
            .split(',')
            .map((provider) => provider.trim())
            .filter((provider) => ['local', 'openai', 'anthropic', 'gemini'].includes(provider));
    }
    async extractWithFallback(document, preferredProvider) {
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
            }
            catch (error) {
                this.logger.warn(`Statement AI provider ${providerName} failed: ${error instanceof Error ? error.message : String(error)}`);
            }
        }
        return null;
    }
};
exports.StatementAiGatewayService = StatementAiGatewayService;
exports.StatementAiGatewayService = StatementAiGatewayService = StatementAiGatewayService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [openai_statement_ai_provider_1.OpenAiStatementAiProvider,
        anthropic_statement_ai_provider_1.AnthropicStatementAiProvider,
        local_statement_ai_provider_1.LocalStatementAiProvider,
        gemini_statement_ai_provider_1.GeminiStatementAiProvider])
], StatementAiGatewayService);
//# sourceMappingURL=statement-ai-gateway.service.js.map
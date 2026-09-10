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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
var AiProviderService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.AiProviderService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const entities_1 = require("../../database/entities");
const ollama_service_1 = require("./ollama.service");
const redact_1 = require("../../common/utils/redact");
const axios_1 = __importDefault(require("axios"));
let AiProviderService = AiProviderService_1 = class AiProviderService {
    constructor(aiConfigRepository, ollamaService) {
        this.aiConfigRepository = aiConfigRepository;
        this.ollamaService = ollamaService;
        this.logger = new common_1.Logger(AiProviderService_1.name);
    }
    async getOrCreateUserConfig(userId) {
        let config = await this.aiConfigRepository.findOne({
            where: { userId },
        });
        if (!config) {
            config = this.aiConfigRepository.create({
                userId,
                provider: entities_1.AIProvider.NONE,
                apiKey: '',
                extraConfig: {
                    features: {
                        emailParsing: true,
                        categorization: true,
                        insights: false,
                        chat: false,
                    },
                },
            });
            config = await this.aiConfigRepository.save(config);
        }
        return config;
    }
    async extractTransactionData(userId, emailContent) {
        const config = await this.getOrCreateUserConfig(userId);
        if (!config.extraConfig?.features?.emailParsing) {
            this.logger.debug(`Email parsing disabled for user ${userId}`);
            return { transactions: [], orders: [] };
        }
        if (!config.isActive) {
            this.logger.warn(`AI config is inactive for user ${userId}`);
            return { transactions: [], orders: [] };
        }
        const redactedContent = {
            from: (0, redact_1.redactPii)(emailContent.from),
            subject: (0, redact_1.redactPii)(emailContent.subject),
            body: (0, redact_1.redactPii)(emailContent.body),
        };
        try {
            let result;
            switch (config.provider) {
                case entities_1.AIProvider.OPENAI:
                    result = await this.extractWithOpenAI(config, redactedContent);
                    break;
                case entities_1.AIProvider.OLLAMA:
                    result = await this.extractWithOllama(config, redactedContent);
                    break;
                case entities_1.AIProvider.NONE:
                default:
                    this.logger.debug('Using pattern matching for email parsing');
                    return { transactions: [], orders: [] };
            }
            await this.updateUsageStats(config.id);
            return result;
        }
        catch (error) {
            this.logger.error(`Failed to extract transaction data for user ${userId}`, error);
            config.extraConfig = { ...(config.extraConfig ?? {}), lastError: error.message };
            await this.aiConfigRepository.save(config);
            return { transactions: [], orders: [] };
        }
    }
    async extractWithOpenAI(config, emailContent) {
        if (!config.apiKey) {
            throw new Error('OpenAI API key not configured');
        }
        const prompt = `Extract transaction and order data from this email:

From: ${emailContent.from}
Subject: ${emailContent.subject}

Body:
${emailContent.body}

Return a JSON object with this structure:
{
  "transactions": [
    {
      "amount": number,
      "currency": "USD" | "INR" | "EUR" etc,
      "date": "YYYY-MM-DD",
      "description": "string",
      "merchant": "string",
      "type": "income" | "expense",
      "confidence": number (0-1)
    }
  ],
  "orders": [
    {
      "orderId": "string",
      "amount": number,
      "items": ["string"],
      "trackingNumber": "string" (optional)
    }
  ]
}`;
        try {
            const response = await this.callOpenAI(config, prompt);
            return this.parseAIResponse(response);
        }
        catch (error) {
            this.logger.error('OpenAI extraction failed', error);
            throw error;
        }
    }
    async extractWithOllama(config, emailContent) {
        if (!config.modelOverride) {
            throw new Error('Ollama model not configured');
        }
        const apiEndpoint = config.extraConfig?.apiEndpoint;
        const timeout = config.extraConfig?.timeout;
        if (apiEndpoint) {
            this.ollamaService.configureClient(apiEndpoint, timeout);
        }
        const result = await this.ollamaService.extractTransactionData(config.modelOverride, emailContent);
        return result;
    }
    async callOpenAI(config, prompt) {
        const response = await axios_1.default.post('https://api.openai.com/v1/chat/completions', {
            model: config.modelOverride || 'gpt-3.5-turbo',
            messages: [
                {
                    role: 'system',
                    content: config.extraConfig?.systemPrompt ||
                        'You are an expert at extracting financial data from emails.',
                },
                {
                    role: 'user',
                    content: prompt,
                },
            ],
            temperature: config.extraConfig?.temperature || 0.3,
            max_tokens: config.extraConfig?.maxTokens || 500,
        }, {
            headers: {
                Authorization: `Bearer ${config.apiKey}`,
                'Content-Type': 'application/json',
            },
            timeout: config.extraConfig?.timeout || 30000,
        });
        return response.data.choices[0].message.content;
    }
    parseAIResponse(response) {
        try {
            const jsonMatch = response.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
                const data = JSON.parse(jsonMatch[0]);
                return {
                    transactions: data.transactions || [],
                    orders: data.orders || [],
                };
            }
            this.logger.warn('No valid JSON found in AI response');
            return { transactions: [], orders: [] };
        }
        catch (error) {
            this.logger.error('Failed to parse AI response', error);
            return { transactions: [], orders: [] };
        }
    }
    async updateUsageStats(configId) {
        const config = await this.aiConfigRepository.findOne({ where: { id: configId } });
        if (config) {
            const extra = config.extraConfig ?? {};
            config.extraConfig = {
                ...extra,
                requestCount: (extra.requestCount || 0) + 1,
                lastUsedAt: new Date().toISOString(),
            };
            await this.aiConfigRepository.save(config);
        }
    }
    async updateConfig(userId, updates) {
        const config = await this.getOrCreateUserConfig(userId);
        Object.assign(config, updates);
        if (config.extraConfig) {
            const extra = { ...config.extraConfig };
            delete extra.lastError;
            config.extraConfig = extra;
        }
        return this.aiConfigRepository.save(config);
    }
    async getAvailableModels(userId) {
        const config = await this.getOrCreateUserConfig(userId);
        switch (config.provider) {
            case entities_1.AIProvider.OLLAMA: {
                const ep = config.extraConfig?.apiEndpoint;
                const to = config.extraConfig?.timeout;
                if (ep) {
                    this.ollamaService.configureClient(ep, to);
                }
                return this.ollamaService.listModels();
            }
            case entities_1.AIProvider.OPENAI:
                return ['gpt-4', 'gpt-4-turbo', 'gpt-3.5-turbo'];
            case entities_1.AIProvider.ANTHROPIC:
                return ['claude-3-opus', 'claude-3-sonnet', 'claude-3-haiku'];
            default:
                return [];
        }
    }
    async testConfiguration(userId) {
        const config = await this.getOrCreateUserConfig(userId);
        if (!config.isActive) {
            return { success: false, message: 'AI configuration is inactive' };
        }
        try {
            switch (config.provider) {
                case entities_1.AIProvider.OPENAI:
                    await this.callOpenAI(config, 'Test connection');
                    return { success: true, message: 'OpenAI connection successful' };
                case entities_1.AIProvider.OLLAMA: {
                    const testEp = config.extraConfig?.apiEndpoint;
                    const testTo = config.extraConfig?.timeout;
                    if (testEp) {
                        this.ollamaService.configureClient(testEp, testTo);
                    }
                    const isHealthy = await this.ollamaService.healthCheck();
                    if (!isHealthy) {
                        return { success: false, message: 'Ollama server is not responding' };
                    }
                    const models = await this.ollamaService.listModels();
                    return {
                        success: true,
                        message: 'Ollama connection successful',
                        models,
                    };
                }
                case entities_1.AIProvider.NONE:
                    return {
                        success: true,
                        message: 'Using pattern matching (no AI)',
                    };
                default:
                    return { success: false, message: 'Unknown AI provider' };
            }
        }
        catch (error) {
            return { success: false, message: error.message };
        }
    }
};
exports.AiProviderService = AiProviderService;
exports.AiProviderService = AiProviderService = AiProviderService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.AiConfig)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        ollama_service_1.OllamaService])
], AiProviderService);
//# sourceMappingURL=ai-provider.service.js.map
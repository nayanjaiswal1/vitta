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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
var AnthropicStatementAiProvider_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.AnthropicStatementAiProvider = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const axios_1 = __importDefault(require("axios"));
let AnthropicStatementAiProvider = AnthropicStatementAiProvider_1 = class AnthropicStatementAiProvider {
    constructor(configService) {
        this.configService = configService;
        this.name = 'anthropic';
        this.logger = new common_1.Logger(AnthropicStatementAiProvider_1.name);
        this.apiKey = this.configService.get('ANTHROPIC_API_KEY');
        this.model = this.configService.get('ANTHROPIC_STATEMENT_MODEL', 'claude-3-5-sonnet-latest');
    }
    isAvailable() {
        return Boolean(this.apiKey);
    }
    async extract(document) {
        const response = await axios_1.default.post('https://api.anthropic.com/v1/messages', {
            model: this.model,
            max_tokens: 4096,
            temperature: 0.1,
            system: 'Extract bank statement transactions into JSON with transactions, openingBalance, closingBalance, accountNumber, bankName, statementPeriod, confidence, and notes.',
            messages: [
                {
                    role: 'user',
                    content: document.extractedText.slice(0, 120000),
                },
            ],
        }, {
            headers: {
                'x-api-key': this.apiKey,
                'anthropic-version': '2023-06-01',
                'Content-Type': 'application/json',
            },
            timeout: 60000,
        });
        const content = response.data.content?.[0]?.text || '{}';
        let parsed;
        try {
            parsed = JSON.parse(content);
        }
        catch (error) {
            this.logger.error('Failed to parse AI response as JSON', error);
            throw new common_1.BadRequestException('Invalid JSON response from AI provider');
        }
        const parsedData = parsed;
        const transactions = parsedData.transactions;
        return {
            parserId: `ai-${this.name}`,
            parserVersion: '1.0.0',
            provider: this.name,
            transactions: this.mapTransactions(transactions),
            openingBalance: parsedData.openingBalance === undefined ? undefined : Number(parsedData.openingBalance),
            closingBalance: parsedData.closingBalance === undefined ? undefined : Number(parsedData.closingBalance),
            accountNumber: parsedData.accountNumberLast4,
            bankName: parsedData.bankName,
            statementPeriod: parsedData.statementPeriod,
            confidence: Number(parsedData.confidence) || 75,
            coverage: document.expectedTransactionRows
                ? (transactions?.length || 0) / document.expectedTransactionRows
                : 1,
            parserNotes: Array.isArray(parsedData.notes) ? parsedData.notes : undefined,
            tokensUsed: (response.data.usage?.input_tokens || 0) + (response.data.usage?.output_tokens || 0),
        };
    }
    mapTransactions(transactions) {
        if (!Array.isArray(transactions)) {
            return [];
        }
        return transactions.map((transaction) => ({
            date: transaction.date,
            description: transaction.description,
            amount: Math.abs(Number(transaction.amount) || 0),
            type: transaction.type === 'credit' ? 'credit' : 'debit',
            balance: transaction.balance === undefined ? undefined : Number(transaction.balance) || undefined,
            reference: transaction.reference,
            category: transaction.currency,
        }));
    }
};
exports.AnthropicStatementAiProvider = AnthropicStatementAiProvider;
exports.AnthropicStatementAiProvider = AnthropicStatementAiProvider = AnthropicStatementAiProvider_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService])
], AnthropicStatementAiProvider);
//# sourceMappingURL=anthropic-statement-ai.provider.js.map
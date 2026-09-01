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
exports.GeminiStatementAiProvider = void 0;
const common_1 = require("@nestjs/common");
const bank_statement_ai_parser_service_1 = require("../bank-statement-ai-parser.service");
let GeminiStatementAiProvider = class GeminiStatementAiProvider {
    constructor(aiParser) {
        this.aiParser = aiParser;
        this.name = 'gemini';
    }
    isAvailable() {
        return this.aiParser.isAvailable();
    }
    async extract(document) {
        const result = await this.aiParser.parseStatement({
            pdfText: document.extractedText,
            includeConfidence: true,
        });
        const validated = this.aiParser.validateAndEnhance(result);
        return {
            parserId: `ai-${this.name}`,
            parserVersion: '1.0.0',
            provider: this.name,
            transactions: validated.transactions,
            openingBalance: validated.openingBalance,
            closingBalance: validated.closingBalance,
            accountNumber: validated.accountNumber,
            bankName: validated.bankName,
            statementPeriod: validated.statementPeriod,
            confidence: validated.confidence,
            coverage: document.expectedTransactionRows
                ? validated.transactions.length / document.expectedTransactionRows
                : 1,
            parserNotes: validated.parserNotes,
        };
    }
};
exports.GeminiStatementAiProvider = GeminiStatementAiProvider;
exports.GeminiStatementAiProvider = GeminiStatementAiProvider = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [bank_statement_ai_parser_service_1.BankStatementAiParserService])
], GeminiStatementAiProvider);
//# sourceMappingURL=gemini-statement-ai.provider.js.map
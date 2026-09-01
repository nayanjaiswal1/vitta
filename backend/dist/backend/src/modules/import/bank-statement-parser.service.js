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
var BankStatementParserService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.BankStatementParserService = void 0;
const common_1 = require("@nestjs/common");
const pdf_parser_service_1 = require("./pdf-parser.service");
const password_handler_service_1 = require("./password-handler.service");
const process_statement_with_password_dto_1 = require("../document-processing/dto/process-statement-with-password.dto");
const entities_1 = require("../../database/entities");
const statement_normalizer_service_1 = require("./statement-parsing/statement-normalizer.service");
const statement_parsing_pipeline_service_1 = require("./statement-parsing/statement-parsing-pipeline.service");
let BankStatementParserService = BankStatementParserService_1 = class BankStatementParserService {
    constructor(pdfParserService, passwordHandlerService, statementNormalizer, statementParsingPipeline) {
        this.pdfParserService = pdfParserService;
        this.passwordHandlerService = passwordHandlerService;
        this.statementNormalizer = statementNormalizer;
        this.statementParsingPipeline = statementParsingPipeline;
        this.logger = new common_1.Logger(BankStatementParserService_1.name);
    }
    async parseStatement(options) {
        const startTime = Date.now();
        this.logger.log(`Starting bank statement parsing for user ${options.userId} with method: ${options.processingMethod || 'auto'}`);
        const pdfData = await this.extractPdfWithPassword(options);
        const normalizedDocument = this.statementNormalizer.normalizePdf(options.filePath, pdfData);
        const pipelineResult = await this.statementParsingPipeline.parse(normalizedDocument, this.mapProcessingMethod(options.processingMethod), options.aiProvider === entities_1.DocumentProcessingProvider.OPENAI ? 'openai' : undefined);
        const processingTimeMs = Date.now() - startTime;
        this.logger.log(`Statement parsing completed in ${processingTimeMs}ms. ` +
            `Method: ${pipelineResult.method}, Transactions: ${pipelineResult.transactions.length}, ` +
            `Confidence: ${pipelineResult.confidence}%`);
        return {
            transactions: pipelineResult.transactions,
            openingBalance: pipelineResult.openingBalance,
            closingBalance: pipelineResult.closingBalance,
            accountNumber: pipelineResult.accountNumber,
            bankName: pipelineResult.bankName,
            statementPeriod: pipelineResult.statementPeriod,
            confidence: pipelineResult.confidence,
            method: pipelineResult.method,
            parserNotes: pipelineResult.parserNotes,
            pdfData,
            processingTimeMs,
            tokensUsed: pipelineResult.tokensUsed,
            cost: pipelineResult.cost,
            fallbackUsed: pipelineResult.fallbackUsed,
            comparisonData: pipelineResult.comparisonData,
            validationIssues: pipelineResult.validationIssues,
            aiProvider: pipelineResult.aiProvider,
        };
    }
    async extractPdfWithPassword(options) {
        try {
            return await this.pdfParserService.parsePdf(options.filePath);
        }
        catch (error) {
            if (error.response?.error !== 'PASSWORD_REQUIRED') {
                throw error;
            }
            this.logger.log('PDF is password-protected, attempting to unlock...');
            const result = await this.passwordHandlerService.attemptUnlock(options.filePath, {
                userPassword: options.password,
                storedPassword: options.passwords?.[0],
                passwordHints: options.passwords?.slice(1),
                user: options.user,
                accountName: options.accountName,
                enableAutoGeneration: options.useAutoGeneration !== false,
                maxAttempts: 20,
            });
            return {
                text: result.text,
                numPages: result.numPages,
                metadata: result.metadata,
                isPasswordProtected: true,
                passwordUsed: result.passwordUsed,
                tables: result.tables,
                confidence: 85,
            };
        }
    }
    mapProcessingMethod(processingMethod) {
        switch (processingMethod) {
            case process_statement_with_password_dto_1.StatementProcessingMethod.REGEX:
                return 'deterministic-only';
            case process_statement_with_password_dto_1.StatementProcessingMethod.AI:
                return 'ai-only';
            case process_statement_with_password_dto_1.StatementProcessingMethod.AUTO:
            default:
                return 'auto';
        }
    }
};
exports.BankStatementParserService = BankStatementParserService;
exports.BankStatementParserService = BankStatementParserService = BankStatementParserService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [pdf_parser_service_1.PdfParserService,
        password_handler_service_1.PasswordHandlerService,
        statement_normalizer_service_1.StatementNormalizerService,
        statement_parsing_pipeline_service_1.StatementParsingPipelineService])
], BankStatementParserService);
//# sourceMappingURL=bank-statement-parser.service.js.map
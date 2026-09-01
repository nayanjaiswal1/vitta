"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const testing_1 = require("@nestjs/testing");
const statement_parsing_pipeline_service_1 = require("./statement-parsing-pipeline.service");
const statement_parser_plugin_registry_service_1 = require("./statement-parser-plugin-registry.service");
const statement_validation_service_1 = require("./statement-validation.service");
const statement_deduplication_service_1 = require("./statement-deduplication.service");
const statement_ai_gateway_service_1 = require("./statement-ai-gateway.service");
describe('StatementParsingPipelineService', () => {
    let service;
    let registry;
    let aiGateway;
    const document = {
        fileType: 'pdf',
        extractedText: 'sample statement text',
        layoutFingerprint: 'fp',
        expectedTransactionRows: 2,
        hasEmbeddedText: true,
        detectedCurrency: 'USD',
    };
    const deterministicResult = {
        parserId: 'regex',
        parserVersion: '1',
        transactions: [
            { date: '2026-01-01', description: 'Salary', amount: 1000, type: 'credit', balance: 1000 },
            { date: '2026-01-02', description: 'Coffee', amount: 10, type: 'debit', balance: 990 },
        ],
        confidence: 92,
        coverage: 1,
        openingBalance: 0,
        closingBalance: 990,
    };
    beforeEach(async () => {
        registry = {
            rank: jest.fn(),
        };
        aiGateway = {
            extractWithFallback: jest.fn(),
        };
        const module = await testing_1.Test.createTestingModule({
            providers: [
                statement_parsing_pipeline_service_1.StatementParsingPipelineService,
                statement_validation_service_1.StatementValidationService,
                statement_deduplication_service_1.StatementDeduplicationService,
                {
                    provide: statement_parser_plugin_registry_service_1.StatementParserPluginRegistryService,
                    useValue: registry,
                },
                {
                    provide: statement_ai_gateway_service_1.StatementAiGatewayService,
                    useValue: aiGateway,
                },
            ],
        }).compile();
        service = module.get(statement_parsing_pipeline_service_1.StatementParsingPipelineService);
    });
    it('prefers deterministic parsing when confidence is strong', async () => {
        registry.rank.mockResolvedValue([
            {
                parse: jest.fn().mockResolvedValue(deterministicResult),
            },
        ]);
        const result = await service.parse(document);
        expect(result.method).toBe('regex');
        expect(result.fallbackUsed).toBe(false);
        expect(aiGateway.extractWithFallback).not.toHaveBeenCalled();
        expect(result.transactions).toHaveLength(2);
    });
    it('falls back to AI when deterministic parsing is weak', async () => {
        registry.rank.mockResolvedValue([
            {
                parse: jest.fn().mockResolvedValue({
                    ...deterministicResult,
                    transactions: [],
                    confidence: 20,
                    coverage: 0,
                }),
            },
        ]);
        aiGateway.extractWithFallback.mockResolvedValue({
            parserId: 'ai-openai',
            parserVersion: '1',
            provider: 'openai',
            transactions: [
                { date: '2026-01-01', description: 'Salary', amount: 1000, type: 'credit', balance: 1000 },
            ],
            confidence: 88,
            coverage: 1,
        });
        const result = await service.parse(document);
        expect(result.fallbackUsed).toBe(true);
        expect(result.method).toBe('ai');
        expect(aiGateway.extractWithFallback).toHaveBeenCalled();
        expect(result.transactions).toHaveLength(1);
    });
    it('removes duplicate transactions after merging deterministic and AI results', async () => {
        registry.rank.mockResolvedValue([
            {
                parse: jest.fn().mockResolvedValue({
                    ...deterministicResult,
                    confidence: 60,
                }),
            },
        ]);
        aiGateway.extractWithFallback.mockResolvedValue({
            parserId: 'ai-gemini',
            parserVersion: '1',
            provider: 'gemini',
            transactions: [
                { date: '2026-01-01', description: 'Salary', amount: 1000, type: 'credit', balance: 1000 },
                { date: '2026-01-02', description: 'Coffee', amount: 10, type: 'debit', balance: 990 },
                { date: '2026-01-02', description: 'Coffee', amount: 10, type: 'debit', balance: 990 },
            ],
            confidence: 71,
            coverage: 1,
        });
        const result = await service.parse(document);
        expect(result.method).toBe('hybrid');
        expect(result.validationIssues.some((issue) => issue.code === 'duplicate_transactions')).toBe(true);
        expect(result.transactions).toHaveLength(2);
    });
});
//# sourceMappingURL=statement-parsing-pipeline.service.spec.js.map
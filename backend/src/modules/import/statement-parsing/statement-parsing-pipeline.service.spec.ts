import { Test, TestingModule } from '@nestjs/testing';
import { StatementParsingPipelineService } from './statement-parsing-pipeline.service';
import { StatementParserPluginRegistryService } from './statement-parser-plugin-registry.service';
import { StatementValidationService } from './statement-validation.service';
import { StatementDeduplicationService } from './statement-deduplication.service';
import { StatementAiGatewayService } from './statement-ai-gateway.service';
import {
  NormalizedStatementDocument,
  StatementParserPluginResult,
} from './statement-parsing.types';

describe('StatementParsingPipelineService', () => {
  let service: StatementParsingPipelineService;
  let registry: { rank: jest.Mock };
  let aiGateway: { extractWithFallback: jest.Mock };

  const document: NormalizedStatementDocument = {
    fileType: 'pdf',
    extractedText: 'sample statement text',
    layoutFingerprint: 'fp',
    expectedTransactionRows: 2,
    hasEmbeddedText: true,
    detectedCurrency: 'USD',
  };

  const deterministicResult: StatementParserPluginResult = {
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

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        StatementParsingPipelineService,
        StatementValidationService,
        StatementDeduplicationService,
        {
          provide: StatementParserPluginRegistryService,
          useValue: registry,
        },
        {
          provide: StatementAiGatewayService,
          useValue: aiGateway,
        },
      ],
    }).compile();

    service = module.get(StatementParsingPipelineService);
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
    expect(result.validationIssues.some((issue) => issue.code === 'duplicate_transactions')).toBe(
      true,
    );
    expect(result.transactions).toHaveLength(2);
  });
});

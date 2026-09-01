"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const common_1 = require("@nestjs/common");
const document_processing_service_1 = require("./document-processing.service");
jest.mock('../import/bank-statement-parser.service', () => ({
    BankStatementParserService: jest.fn().mockImplementation(() => ({})),
}));
jest.mock('../import/statement-metadata-extractor.service', () => ({
    StatementMetadataExtractorService: jest.fn().mockImplementation(() => ({})),
}));
jest.mock('../accounts/account-matching.service', () => ({
    AccountMatchingService: jest.fn().mockImplementation(() => ({})),
}));
describe('DocumentProcessingService', () => {
    let service;
    const requestRepository = {
        create: jest.fn((value) => value),
        findOne: jest.fn(),
        save: jest.fn(),
    };
    const responseRepository = {
        save: jest.fn(),
    };
    const reviewRepository = {
        findOne: jest.fn(),
        save: jest.fn(),
        create: jest.fn((value) => value),
    };
    const transactionDocumentIngestionService = {
        importStatementTransactions: jest.fn(),
    };
    const transactionsService = {
        removeStatementTransactions: jest.fn(),
    };
    beforeEach(() => {
        jest.clearAllMocks();
        service = new document_processing_service_1.DocumentProcessingService(requestRepository, reviewRepository, responseRepository, {}, {}, {}, {}, {}, {}, {}, {}, {}, {}, transactionDocumentIngestionService, transactionsService);
    });
    it('queues review when confidence is below the threshold', async () => {
        reviewRepository.findOne.mockResolvedValue(null);
        responseRepository.save.mockImplementation(async (value) => value);
        const request = { id: 'req-1', userId: 'user-1' };
        const response = {
            id: 'resp-1',
            requestId: 'req-1',
            responsePayload: {},
            extractedData: { merchantName: 'Cafe', amount: 20, date: '2026-03-01' },
            provider: 'openai',
            confidence: 50,
        };
        await service.queueReviewIfNeeded(request, response);
        expect(reviewRepository.save).toHaveBeenCalledWith(expect.objectContaining({
            requestId: 'req-1',
            responseId: 'resp-1',
            reason: 'low_confidence',
        }));
        expect(response.reviewRequired).toBeTruthy();
    });
    it('throws when a duplicate document hash exists', async () => {
        requestRepository.findOne.mockResolvedValue({ id: 'existing' });
        await expect(service.ensureUniqueDocument('user-1', 'hash-123', false)).rejects.toBeInstanceOf(common_1.BadRequestException);
    });
    it('queues review when a statement extracts no transactions', async () => {
        reviewRepository.findOne.mockResolvedValue(null);
        responseRepository.save.mockImplementation(async (value) => value);
        const request = { id: 'req-2', userId: 'user-1' };
        const response = {
            id: 'resp-2',
            requestId: 'req-2',
            responsePayload: {
                validationIssues: [{ severity: 'error', message: 'No transactions were extracted.' }],
            },
            extractedData: {
                transactions: [],
                importedTransactionCount: 0,
            },
            provider: 'openai',
            confidence: 82,
        };
        await service.queueReviewIfNeeded(request, response);
        expect(reviewRepository.save).toHaveBeenCalledWith(expect.objectContaining({
            requestId: 'req-2',
            responseId: 'resp-2',
            reason: 'statement_validation_error',
        }));
        expect(response.reviewRequired).toBeTruthy();
    });
});
//# sourceMappingURL=document-processing.service.spec.js.map
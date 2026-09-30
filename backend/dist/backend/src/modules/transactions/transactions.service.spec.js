"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const testing_1 = require("@nestjs/testing");
const typeorm_1 = require("@nestjs/typeorm");
const bull_1 = require("@nestjs/bull");
const common_1 = require("@nestjs/common");
const transactions_service_1 = require("./transactions.service");
const entities_1 = require("../../database/entities");
const document_processing_response_entity_1 = require("../../database/entities/document-processing-response.entity");
const accounts_service_1 = require("../accounts/accounts.service");
const audit_service_1 = require("../audit/audit.service");
const transaction_pattern_service_1 = require("./transaction-pattern.service");
const typeorm_2 = require("typeorm");
const transaction_jobs_processor_1 = require("./transaction-jobs.processor");
const entities_2 = require("../../database/entities");
const storage_service_1 = require("../../common/storage/storage.service");
const transaction_collaboration_service_1 = require("./transaction-collaboration.service");
describe('TransactionsService', () => {
    let service;
    const mockTransactionRepository = {
        create: jest.fn().mockImplementation((dto) => dto),
        save: jest
            .fn()
            .mockImplementation((transaction) => Promise.resolve({ id: 'uuid', ...transaction })),
        findOne: jest.fn(),
        find: jest.fn(),
    };
    const mockLineItemRepository = {
        create: jest.fn().mockImplementation((dto) => dto),
        save: jest.fn(),
    };
    const mockDocumentProcessingResponseRepository = {
        findOne: jest.fn().mockResolvedValue(null),
    };
    const mockAuditLogRepository = {
        find: jest.fn().mockResolvedValue([]),
        createQueryBuilder: jest.fn(() => ({
            where: jest.fn().mockReturnThis(),
            andWhere: jest.fn().mockReturnThis(),
            orderBy: jest.fn().mockReturnThis(),
            getMany: jest.fn().mockResolvedValue([]),
        })),
    };
    const mockAccountsService = {
        updateBalance: jest.fn().mockResolvedValue({}),
    };
    const mockAuditService = {
        logTransactionChange: jest.fn().mockResolvedValue({}),
    };
    const mockPatternService = {};
    const mockQueue = {
        add: jest.fn().mockResolvedValue({}),
    };
    const mockStorageService = {
        storeUploadedFile: jest.fn().mockResolvedValue({
            fileName: 'receipt.pdf',
            originalFileName: 'receipt.pdf',
            mimeType: 'application/pdf',
            storageKey: 'transactions/receipt.pdf',
            url: '/uploads/transactions/receipt.pdf',
        }),
        delete: jest.fn(),
    };
    const collaborationService = new transaction_collaboration_service_1.TransactionCollaborationService();
    const mockManagerAccountRepository = {
        findOne: jest
            .fn()
            .mockResolvedValue({ id: 'acc-uuid', userId: 'user-uuid', currency: 'INR', isActive: true }),
        increment: jest.fn().mockResolvedValue({}),
    };
    const mockManagerTagRepository = {
        findBy: jest.fn().mockResolvedValue([]),
    };
    const mockManagerTransactionRepository = {
        create: jest.fn().mockImplementation((dto) => dto),
        save: jest
            .fn()
            .mockImplementation((transaction) => Promise.resolve({ id: 'uuid', ...transaction })),
        findOne: jest.fn(),
    };
    const mockManager = {
        create: jest.fn().mockImplementation((entity, dto) => dto),
        save: jest.fn().mockImplementation((item) => Promise.resolve({ id: 'uuid', ...item })),
        getRepository: jest.fn().mockImplementation((entity) => {
            if (entity === entities_1.Account)
                return mockManagerAccountRepository;
            if (entity?.name === 'Tag')
                return mockManagerTagRepository;
            if (entity === entities_1.Transaction)
                return mockManagerTransactionRepository;
            return {
                findOne: jest.fn().mockResolvedValue({ id: 'acc-uuid', userId: 'user-uuid' }),
                find: jest.fn(async ({ where }) => where[0].id.value.map((id) => ({ id }))),
            };
        }),
    };
    const mockDataSource = {
        transaction: jest.fn().mockImplementation((cb) => cb(mockManager)),
        getRepository: jest.fn().mockReturnValue({
            findOne: jest.fn().mockResolvedValue({ id: 'acc-uuid', userId: 'user-uuid' }),
        }),
    };
    beforeEach(async () => {
        jest.clearAllMocks();
        mockManagerAccountRepository.findOne.mockResolvedValue({
            id: 'acc-uuid',
            userId: 'user-uuid',
            currency: 'INR',
            isActive: true,
        });
        mockManagerAccountRepository.increment.mockResolvedValue({});
        mockManagerTagRepository.findBy.mockResolvedValue([]);
        mockManagerTransactionRepository.create.mockImplementation((dto) => dto);
        mockManagerTransactionRepository.save.mockImplementation((transaction) => Promise.resolve({ id: 'uuid', ...transaction }));
        mockManagerTransactionRepository.findOne.mockResolvedValue({
            id: 'uuid',
            userId: 'user-uuid',
            amount: 100,
            version: 3,
            type: entities_2.TransactionType.EXPENSE,
            description: 'Test transaction',
            date: new Date('2026-03-07T00:00:00.000Z'),
            accountId: 'acc-uuid',
            categoryId: 'cat-uuid',
            currency: 'INR',
            metadata: {},
            account: { id: 'acc-uuid', userId: 'user-uuid', name: 'Primary account' },
            category: { id: 'cat-uuid', name: 'General' },
            tags: [],
            lineItems: [],
            source: entities_2.TransactionSource.MANUAL,
            sourceId: null,
        });
        mockTransactionRepository.findOne.mockResolvedValue({
            id: 'uuid',
            userId: 'user-uuid',
            amount: 100,
            version: 3,
            type: entities_2.TransactionType.EXPENSE,
            description: 'Test transaction',
            date: new Date('2026-03-07T00:00:00.000Z'),
            accountId: 'acc-uuid',
            categoryId: 'cat-uuid',
            currency: 'INR',
            metadata: {},
            account: { id: 'acc-uuid', userId: 'user-uuid', name: 'Primary account' },
            category: { id: 'cat-uuid', name: 'General' },
            tags: [],
            lineItems: [],
            source: entities_2.TransactionSource.MANUAL,
            sourceId: null,
        });
        mockTransactionRepository.find.mockResolvedValue([
            {
                id: 'uuid',
                userId: 'user-uuid',
                amount: 100,
                version: 1,
                type: entities_2.TransactionType.EXPENSE,
                description: 'Test transaction',
                date: new Date('2026-03-07T00:00:00.000Z'),
                accountId: 'acc-uuid',
                categoryId: 'cat-uuid',
                currency: 'INR',
                metadata: {},
                account: { id: 'acc-uuid', userId: 'user-uuid', name: 'Primary account' },
                category: { id: 'cat-uuid', name: 'General' },
                tags: [],
                lineItems: [],
                source: entities_2.TransactionSource.MANUAL,
                sourceId: null,
            },
        ]);
        const module = await testing_1.Test.createTestingModule({
            providers: [
                transactions_service_1.TransactionsService,
                {
                    provide: (0, typeorm_1.getRepositoryToken)(entities_1.Transaction),
                    useValue: mockTransactionRepository,
                },
                {
                    provide: (0, typeorm_1.getRepositoryToken)(entities_1.TransactionLineItem),
                    useValue: mockLineItemRepository,
                },
                {
                    provide: (0, typeorm_1.getRepositoryToken)(document_processing_response_entity_1.DocumentProcessingResponse),
                    useValue: mockDocumentProcessingResponseRepository,
                },
                {
                    provide: (0, typeorm_1.getRepositoryToken)(entities_1.AuditLog),
                    useValue: mockAuditLogRepository,
                },
                {
                    provide: accounts_service_1.AccountsService,
                    useValue: mockAccountsService,
                },
                {
                    provide: audit_service_1.AuditService,
                    useValue: mockAuditService,
                },
                {
                    provide: transaction_pattern_service_1.TransactionPatternService,
                    useValue: mockPatternService,
                },
                {
                    provide: typeorm_2.DataSource,
                    useValue: mockDataSource,
                },
                {
                    provide: (0, bull_1.getQueueToken)(transaction_jobs_processor_1.TRANSACTION_JOBS_QUEUE),
                    useValue: mockQueue,
                },
                {
                    provide: storage_service_1.StorageService,
                    useValue: mockStorageService,
                },
                {
                    provide: transaction_collaboration_service_1.TransactionCollaborationService,
                    useValue: collaborationService,
                },
            ],
        }).compile();
        service = module.get(transactions_service_1.TransactionsService);
    });
    it('should be defined', () => {
        expect(service).toBeDefined();
    });
    describe('create', () => {
        it('should create a transaction and update account balance', async () => {
            const userId = 'user-uuid';
            const createDto = {
                type: entities_2.TransactionType.EXPENSE,
                amount: 100,
                description: 'Test transaction',
                date: new Date(),
                accountId: 'acc-uuid',
                categoryId: 'cat-uuid',
            };
            const result = await service.create(userId, createDto);
            expect(result).toBeDefined();
            expect(mockDataSource.transaction).toHaveBeenCalled();
            expect(mockManagerAccountRepository.increment).toHaveBeenCalledWith({ id: 'acc-uuid' }, 'balance', -100);
            expect(mockAuditService.logTransactionChange).toHaveBeenCalled();
            expect(mockQueue.add).toHaveBeenCalledWith('pattern-learning', expect.any(Object), expect.any(Object));
        });
    });
    describe('update', () => {
        it('rejects stale transaction versions', async () => {
            await expect(service.update('uuid', 'user-uuid', {
                version: 2,
                notes: 'stale update',
            })).rejects.toBeInstanceOf(common_1.ConflictException);
        });
        it('strips reserved metadata keys from updates', async () => {
            const transactionRepo = {
                findOne: jest.fn().mockResolvedValue({
                    id: 'uuid',
                    userId: 'user-uuid',
                    version: 3,
                    amount: 100,
                    type: entities_2.TransactionType.EXPENSE,
                    description: 'Test transaction',
                    date: new Date('2026-03-07T00:00:00.000Z'),
                    accountId: 'acc-uuid',
                    categoryId: 'cat-uuid',
                    currency: 'INR',
                    metadata: { scope: 'personal', status: 'confirmed' },
                    account: { id: 'acc-uuid', userId: 'user-uuid', name: 'Primary account' },
                    category: { id: 'cat-uuid', name: 'General' },
                    tags: [],
                }),
                save: jest.fn().mockImplementation(async (entity) => ({
                    ...entity,
                    version: entity.version + 1,
                })),
            };
            const accountRepo = {
                increment: jest.fn().mockResolvedValue({}),
            };
            mockDataSource.transaction.mockImplementationOnce((cb) => cb({
                getRepository: jest.fn().mockImplementation((entity) => {
                    if (entity === entities_1.Transaction)
                        return transactionRepo;
                    if (entity === entities_1.Account)
                        return accountRepo;
                    return {};
                }),
            }));
            await service.update('uuid', 'user-uuid', {
                version: 3,
                contextSnapshot: {
                    ownerUserId: 'malicious-user',
                    status: 'cancelled',
                    customFlag: true,
                },
            });
            expect(transactionRepo.save).toHaveBeenCalledWith(expect.objectContaining({
                metadata: expect.objectContaining({
                    scope: 'personal',
                    status: 'confirmed',
                    customFlag: true,
                }),
            }));
            expect(transactionRepo.save).toHaveBeenCalledWith(expect.not.objectContaining({
                metadata: expect.objectContaining({
                    ownerUserId: 'malicious-user',
                }),
            }));
        });
    });
    describe('addAttachments', () => {
        it('stores uploaded attachments in metadata and audit log', async () => {
            const file = {
                originalname: 'receipt.pdf',
                mimetype: 'application/pdf',
            };
            const result = await service.addAttachments('uuid', 'user-uuid', [file]);
            expect(mockStorageService.storeUploadedFile).toHaveBeenCalledTimes(1);
            expect(mockTransactionRepository.save).toHaveBeenCalledWith(expect.objectContaining({
                attachments: ['transactions/receipt.pdf'],
                metadata: expect.objectContaining({
                    attachments: [
                        expect.objectContaining({
                            storageKey: 'transactions/receipt.pdf',
                        }),
                    ],
                }),
            }));
            expect(mockAuditService.logTransactionChange).toHaveBeenCalled();
            expect(result).toBeDefined();
        });
    });
    describe('recordSettlement', () => {
        it('appends settlement records and recalculates collaboration balances', async () => {
            const transactionRepo = {
                findOne: jest.fn().mockResolvedValue({
                    id: 'uuid',
                    userId: 'user-uuid',
                    version: 3,
                    amount: 100,
                    type: entities_2.TransactionType.EXPENSE,
                    description: 'Dinner',
                    date: new Date('2026-03-07T00:00:00.000Z'),
                    accountId: 'acc-uuid',
                    categoryId: 'cat-uuid',
                    currency: 'INR',
                    metadata: {
                        scope: 'shared',
                        collaboration: {
                            contextType: 'shared',
                            splitMethod: 'equal',
                            payerParticipantId: 'p1',
                            participants: [
                                { id: 'p1', displayName: 'You', userId: 'user-uuid', isOwner: true },
                                { id: 'p2', displayName: 'Amit' },
                            ],
                        },
                    },
                    account: { id: 'acc-uuid', userId: 'user-uuid', name: 'Primary account' },
                    category: { id: 'cat-uuid', name: 'General' },
                    tags: [],
                }),
                save: jest.fn().mockImplementation(async (entity) => entity),
            };
            mockDataSource.transaction.mockImplementationOnce((cb) => cb({
                getRepository: jest.fn().mockImplementation((entity) => {
                    if (entity === entities_1.Transaction)
                        return transactionRepo;
                    return {};
                }),
            }));
            const result = await service.recordSettlement('uuid', 'user-uuid', {
                fromParticipantId: 'p2',
                toParticipantId: 'p1',
                amount: 50,
                note: 'Paid back',
            });
            expect(transactionRepo.save).toHaveBeenCalledWith(expect.objectContaining({
                metadata: expect.objectContaining({
                    collaboration: expect.objectContaining({
                        settlementRecords: [
                            expect.objectContaining({
                                fromParticipantId: 'p2',
                                toParticipantId: 'p1',
                                amount: 50,
                            }),
                        ],
                        balanceSummary: expect.objectContaining({
                            isSettled: true,
                        }),
                    }),
                }),
            }));
            expect(result).toBeDefined();
        });
    });
});
//# sourceMappingURL=transactions.service.spec.js.map
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { getQueueToken } from '@nestjs/bull';
import { ConflictException } from '@nestjs/common';
import { TransactionsService } from './transactions.service';
import { Transaction, TransactionLineItem, Account, AuditLog, ChangeSet } from '@database/entities';
import { DocumentProcessingResponse } from '@database/entities/document-processing-response.entity';
import { AccountsService } from '../accounts/accounts.service';
import { AuditService } from '../audit/audit.service';
import { TransactionPatternService } from './transaction-pattern.service';
import { DataSource } from 'typeorm';
import { TRANSACTION_JOBS_QUEUE } from './transaction-jobs.processor';
import { TransactionType, TransactionSource } from '@database/entities';
import { StorageService } from '@common/storage/storage.service';
import { TransactionCollaborationService } from './transaction-collaboration.service';

describe('TransactionsService', () => {
  let service: TransactionsService;
  const mockTransactionRepository = {
    create: jest.fn().mockImplementation((dto) => dto),
    save: jest
      .fn()
      .mockImplementation((transaction) => Promise.resolve({ id: 'uuid', ...transaction })),
    findOne: jest.fn(),
    find: jest.fn(),
    // Refund-link totals (withRefundLinks): no refunds in these tests.
    createQueryBuilder: jest.fn(() => {
      const qb: Record<string, jest.Mock> = {};
      for (const m of ['select', 'addSelect', 'where', 'andWhere', 'groupBy']) {
        qb[m] = jest.fn(() => qb);
      }
      qb.getRawMany = jest.fn().mockResolvedValue([]);
      return qb;
    }),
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

  const collaborationService = new TransactionCollaborationService();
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
      if (entity === Account) return mockManagerAccountRepository;
      if ((entity as { name?: string })?.name === 'Tag') return mockManagerTagRepository;
      if (entity === Transaction) return mockManagerTransactionRepository;
      return {
        findOne: jest.fn().mockResolvedValue({ id: 'acc-uuid', userId: 'user-uuid' }),
        // Category ownership check: every requested id (an In() operator) exists.
        find: jest.fn(async ({ where }) => where[0].id.value.map((id: string) => ({ id }))),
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
    mockManagerTransactionRepository.save.mockImplementation((transaction) =>
      Promise.resolve({ id: 'uuid', ...transaction }),
    );
    mockManagerTransactionRepository.findOne.mockResolvedValue({
      id: 'uuid',
      userId: 'user-uuid',
      amount: 100,
      version: 3,
      type: TransactionType.EXPENSE,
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
      source: TransactionSource.MANUAL,
      sourceId: null,
    });
    mockTransactionRepository.findOne.mockResolvedValue({
      id: 'uuid',
      userId: 'user-uuid',
      amount: 100,
      version: 3,
      type: TransactionType.EXPENSE,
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
      source: TransactionSource.MANUAL,
      sourceId: null,
    });
    mockTransactionRepository.find.mockResolvedValue([
      {
        id: 'uuid',
        userId: 'user-uuid',
        amount: 100,
        version: 1,
        type: TransactionType.EXPENSE,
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
        source: TransactionSource.MANUAL,
        sourceId: null,
      },
    ]);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TransactionsService,
        {
          provide: getRepositoryToken(Transaction),
          useValue: mockTransactionRepository,
        },
        {
          provide: getRepositoryToken(TransactionLineItem),
          useValue: mockLineItemRepository,
        },
        {
          provide: getRepositoryToken(DocumentProcessingResponse),
          useValue: mockDocumentProcessingResponseRepository,
        },
        {
          provide: getRepositoryToken(AuditLog),
          useValue: mockAuditLogRepository,
        },
        {
          provide: getRepositoryToken(ChangeSet),
          useValue: { create: jest.fn((x) => x), save: jest.fn(async (x) => ({ id: 'cs', ...x })) },
        },
        {
          provide: AccountsService,
          useValue: mockAccountsService,
        },
        {
          provide: AuditService,
          useValue: mockAuditService,
        },
        {
          provide: TransactionPatternService,
          useValue: mockPatternService,
        },
        {
          provide: DataSource,
          useValue: mockDataSource,
        },
        {
          provide: getQueueToken(TRANSACTION_JOBS_QUEUE),
          useValue: mockQueue,
        },
        {
          provide: StorageService,
          useValue: mockStorageService,
        },
        {
          provide: TransactionCollaborationService,
          useValue: collaborationService,
        },
      ],
    }).compile();

    service = module.get<TransactionsService>(TransactionsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should create a transaction and update account balance', async () => {
      const userId = 'user-uuid';
      const createDto = {
        type: TransactionType.EXPENSE,
        amount: 100,
        description: 'Test transaction',
        date: new Date(),
        accountId: 'acc-uuid',
        categoryId: 'cat-uuid',
      };

      const result = await service.create(userId, createDto as any);

      expect(result).toBeDefined();
      expect(mockDataSource.transaction).toHaveBeenCalled();
      expect(mockManagerAccountRepository.increment).toHaveBeenCalledWith(
        { id: 'acc-uuid' },
        'balance',
        -100,
      );
      expect(mockAuditService.logTransactionChange).toHaveBeenCalled();
      expect(mockQueue.add).toHaveBeenCalledWith(
        'pattern-learning',
        expect.any(Object),
        expect.any(Object),
      );
    });
  });

  describe('update', () => {
    it('rejects stale transaction versions', async () => {
      await expect(
        service.update('uuid', 'user-uuid', {
          version: 2,
          notes: 'stale update',
        } as any),
      ).rejects.toBeInstanceOf(ConflictException);
    });

    it('strips reserved metadata keys from updates', async () => {
      const transactionRepo = {
        findOne: jest.fn().mockResolvedValue({
          id: 'uuid',
          userId: 'user-uuid',
          version: 3,
          amount: 100,
          type: TransactionType.EXPENSE,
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

      mockDataSource.transaction.mockImplementationOnce((cb) =>
        cb({
          getRepository: jest.fn().mockImplementation((entity) => {
            if (entity === Transaction) return transactionRepo;
            if (entity === Account) return accountRepo;
            return { findOne: jest.fn().mockResolvedValue(null) };
          }),
        }),
      );

      await service.update('uuid', 'user-uuid', {
        version: 3,
        contextSnapshot: {
          ownerUserId: 'malicious-user',
          status: 'cancelled',
          customFlag: true,
        },
      } as any);

      expect(transactionRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({
          metadata: expect.objectContaining({
            scope: 'personal',
            status: 'confirmed',
            customFlag: true,
          }),
        }),
      );
      expect(transactionRepo.save).toHaveBeenCalledWith(
        expect.not.objectContaining({
          metadata: expect.objectContaining({
            ownerUserId: 'malicious-user',
          }),
        }),
      );
    });
  });

  describe('addAttachments', () => {
    it('stores uploaded attachments in metadata and audit log', async () => {
      const file = {
        originalname: 'receipt.pdf',
        mimetype: 'application/pdf',
      } as Express.Multer.File;

      const result = await service.addAttachments('uuid', 'user-uuid', [file]);

      expect(mockStorageService.storeUploadedFile).toHaveBeenCalledTimes(1);
      expect(mockTransactionRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({
          attachments: ['transactions/receipt.pdf'],
          metadata: expect.objectContaining({
            attachments: [
              expect.objectContaining({
                storageKey: 'transactions/receipt.pdf',
              }),
            ],
          }),
        }),
      );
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
          type: TransactionType.EXPENSE,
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

      mockDataSource.transaction.mockImplementationOnce((cb) =>
        cb({
          getRepository: jest.fn().mockImplementation((entity) => {
            if (entity === Transaction) return transactionRepo;
            return {};
          }),
        }),
      );

      const result = await service.recordSettlement('uuid', 'user-uuid', {
        fromParticipantId: 'p2',
        toParticipantId: 'p1',
        amount: 50,
        note: 'Paid back',
      });

      expect(transactionRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({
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
        }),
      );
      expect(result).toBeDefined();
    });
  });
});

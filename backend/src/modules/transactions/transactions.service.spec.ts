import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { getQueueToken } from '@nestjs/bull';
import { TransactionsService } from './transactions.service';
import { Transaction, TransactionLineItem, Account, AuditLog } from '@database/entities';
import { DocumentProcessingResponse } from '@database/entities/document-processing-response.entity';
import { AccountsService } from '../accounts/accounts.service';
import { AuditService } from '../audit/audit.service';
import { TransactionPatternService } from './transaction-pattern.service';
import { DataSource } from 'typeorm';
import { TRANSACTION_JOBS_QUEUE } from './transaction-jobs.processor';
import { TransactionType, TransactionSourceType } from '@database/entities';
import { StorageService } from '@common/storage/storage.service';

describe('TransactionsService', () => {
  let service: TransactionsService;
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
    storeUploadedFile: jest.fn(),
    delete: jest.fn(),
  };

  const mockManager = {
    create: jest.fn().mockImplementation((entity, dto) => dto),
    save: jest.fn().mockImplementation((item) => Promise.resolve({ id: 'uuid', ...item })),
    getRepository: jest.fn().mockReturnValue({
      findOne: jest.fn().mockResolvedValue({ id: 'acc-uuid', userId: 'user-uuid' }),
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
    mockTransactionRepository.findOne.mockResolvedValue({
      id: 'uuid',
      userId: 'user-uuid',
      amount: 100,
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
      isDeleted: false,
      sourceType: TransactionSourceType.MANUAL,
      sourceId: null,
    });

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
      expect(mockAccountsService.updateBalance).toHaveBeenCalledWith('acc-uuid', -100, userId);
      expect(mockAuditService.logTransactionChange).toHaveBeenCalled();
      expect(mockQueue.add).toHaveBeenCalledWith(
        'pattern-learning',
        expect.any(Object),
        expect.any(Object),
      );
    });
  });
});

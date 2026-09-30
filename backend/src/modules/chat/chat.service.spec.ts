import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ConfigService } from '@nestjs/config';
import {
  Account,
  Category,
  ChatConversation,
  ChatMessage,
  Transaction,
  TransactionType,
} from '@database/entities';
import { ChatService } from './chat.service';
import { DocumentProcessingService } from '../document-processing/document-processing.service';
import { TransactionsService } from '../transactions/transactions.service';
import { NlpParserService } from '../nlp/nlp-parser.service';
import { IntentClassifierService } from '../nlp/intent-classifier.service';
import { EntityLinkerService } from '../nlp/entity-linker.service';
import { StorageService } from '@common/storage/storage.service';
import { TransactionDocumentIngestionService } from '../transactions/transaction-document-ingestion.service';
import { MessageIntent } from '../nlp/dto/parsed-message.dto';

jest.mock('../document-processing/document-processing.service', () => ({
  DocumentProcessingService: class DocumentProcessingService {},
}));

describe('ChatService', () => {
  let service: ChatService;

  const mockTransactionsService = {
    create: jest.fn().mockResolvedValue({
      id: 'txn-1',
      description: 'Dinner',
      amount: 1200,
      currency: 'INR',
      status: 'pending_review',
      scope: 'shared',
      collaboration: null,
    }),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ChatService,
        {
          provide: getRepositoryToken(Transaction),
          useValue: {},
        },
        {
          provide: getRepositoryToken(Category),
          useValue: {},
        },
        {
          provide: getRepositoryToken(Account),
          useValue: {
            findOne: jest.fn().mockResolvedValue({ id: 'acc-1' }),
          },
        },
        {
          provide: getRepositoryToken(ChatConversation),
          useValue: {},
        },
        {
          provide: getRepositoryToken(ChatMessage),
          useValue: {},
        },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn().mockReturnValue(undefined),
          },
        },
        {
          provide: DocumentProcessingService,
          useValue: {},
        },
        {
          provide: TransactionsService,
          useValue: mockTransactionsService,
        },
        {
          provide: TransactionDocumentIngestionService,
          useValue: {},
        },
        {
          provide: NlpParserService,
          useValue: {},
        },
        {
          provide: IntentClassifierService,
          useValue: {},
        },
        {
          provide: EntityLinkerService,
          useValue: {},
        },
        {
          provide: StorageService,
          useValue: {},
        },
      ],
    }).compile();

    service = module.get<ChatService>(ChatService);
  });

  it('creates pending-review chat transactions and emits a transaction card', async () => {
    const result = await (service as any).handleCreateTransaction(
      'user-1',
      {
        intent: MessageIntent.CREATE_TRANSACTION,
        amount: 1200,
        description: 'Dinner',
        transactionType: TransactionType.EXPENSE,
        confidence: 0.92,
        mentions: [],
        participantIds: [],
      },
      {
        draftTransaction: {
          scope: 'shared',
        },
      },
    );

    expect(mockTransactionsService.create).toHaveBeenCalledWith(
      'user-1',
      expect.objectContaining({
        amount: 1200,
        status: 'pending_review',
        reviewRequired: true,
      }),
    );
    expect(result.pendingReview).toBe(true);
    expect(result.transactionCard).toEqual(
      expect.objectContaining({
        kind: 'transaction_card',
        transactionId: 'txn-1',
      }),
    );
  });
});

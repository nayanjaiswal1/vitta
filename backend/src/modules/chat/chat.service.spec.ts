import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ConfigService } from '@nestjs/config';
import {
  Account,
  ChatConversation,
  ChatMessage,
  Transaction,
  TransactionType,
} from '@database/entities';
import { ChatService } from './chat.service';
import { TransactionsService } from '../transactions/transactions.service';
import { NlpParserService } from '../nlp/nlp-parser.service';
import { IntentClassifierService } from '../nlp/intent-classifier.service';
import { EntityLinkerService } from '../nlp/entity-linker.service';
import { MessageIntent } from '../nlp/dto/parsed-message.dto';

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
          provide: TransactionsService,
          useValue: mockTransactionsService,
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

  describe('questions', () => {
    const rows = Array.from({ length: 25 }, (_, i) => ({
      id: `${i}`,
      amount: 10,
      type: TransactionType.EXPENSE,
      currency: 'INR',
    }));
    const find = jest.fn(async (o: any) => (o.take ? rows.slice(0, o.take) : rows));
    const findAccounts = jest.fn();

    beforeEach(() => {
      (service as any).transactionRepository = {
        find,
        manager: { getRepository: () => ({ findOne: async () => null }) },
      };
      (service as any).accountRepository = { find: findAccounts };
    });

    const ask = (originalMessage: string, extra = {}) =>
      (service as any).handleQuery('user-1', {
        originalMessage,
        accountId: 'default-account',
        ...extra,
      });

    it('answers a balance question from the accounts, one total per currency', async () => {
      findAccounts.mockResolvedValue([
        { name: 'Bank', balance: 150000, currency: 'INR' },
        { name: 'Card', balance: -5000, currency: 'INR' },
        { name: 'US', balance: 20, currency: 'USD' },
      ]);
      const { message } = await ask('What is my total balance?');

      expect(message).toBe('Your total balance is ₹1,45,000.00 + $20.00 across 3 accounts.');
      expect(findAccounts.mock.calls[0][0].where).not.toHaveProperty('id');
    });

    it('totals every matching expense, not just the 20 rows it lists', async () => {
      const result = await ask('How much did I spend this month?', {
        dateExpression: 'this month',
      });

      expect(result.message).toBe('You spent ₹250.00 this month (25 transactions).');
      expect(result.transactions).toHaveLength(20);
      expect(find.mock.calls[0][0].where).toMatchObject({ type: TransactionType.EXPENSE });
      expect(find.mock.calls[0][0].where).not.toHaveProperty('accountId');
    });
  });
});

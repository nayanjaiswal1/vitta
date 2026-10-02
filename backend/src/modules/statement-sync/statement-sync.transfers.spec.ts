import { TransactionType } from '@database/entities';
import { StatementSyncService } from './statement-sync.service';

const BANK = { id: 'b0000000-0000-4000-8000-000000000001', name: 'HDFC Savings', type: 'bank' };
const CARD = { id: 'c0000000-0000-4000-8000-000000000002', name: 'Amex Card', type: 'credit_card' };

const file = (statements: unknown[]) =>
  ({
    buffer: Buffer.from(JSON.stringify({ statements })),
    originalname: 'statements.json',
  }) as Express.Multer.File;

const bankLine = {
  date: '2026-09-10',
  description: 'AMEX CARD PAYMENT',
  amount: 5000,
  type: 'expense',
};
const cardLine = {
  date: '2026-09-11',
  description: 'PAYMENT RECEIVED',
  amount: 5000,
  type: 'income',
};

function setup(existing: Record<string, unknown>[] = []) {
  const transactionRepository = {
    // Per-account previews see nothing; the cross-account candidate lookup sees `existing`.
    find: jest.fn(async ({ where }) => (Array.isArray(where) ? [] : existing)),
    findOne: jest.fn(async ({ where }) => existing.find((t) => t.id === where.id) ?? null),
    // The "verified by statement" stamp.
    createQueryBuilder: jest.fn(() => {
      const qb: any = {};
      for (const m of ['update', 'set', 'where', 'setParameter']) qb[m] = () => qb;
      qb.execute = jest.fn(async () => ({}));
      return qb;
    }),
  };
  const transactionsService = {
    createBatchFromIngestion: jest.fn(async (_u: string, inputs: unknown[]) => inputs),
    update: jest.fn(async () => ({})),
  };
  const accountRepository = {
    find: jest.fn(async () => [BANK, CARD]),
    update: jest.fn(),
    create: jest.fn((a) => a),
    save: jest.fn(async (a) => ({ ...a, id: 'n0000000-0000-4000-8000-000000000009' })),
  };
  const changeHistoryService = { record: jest.fn(async () => ({ id: 'set-1' })) };
  const service = new StatementSyncService(
    accountRepository as any,
    transactionRepository as any,
    { findOne: jest.fn(async () => null) } as any,
    { findBestMatchingAccount: jest.fn() } as any,
    transactionsService as any,
    changeHistoryService as any,
  );
  return { service, transactionsService, accountRepository, changeHistoryService };
}

describe('StatementSyncService transfers', () => {
  it('pairs a card payment across two statements in one file', async () => {
    const { service } = setup();
    const { statements } = await service.preview(
      'user',
      file([
        { account: { name: BANK.name }, transactions: [bankLine] },
        { account: { name: CARD.name }, transactions: [cardLine] },
      ]),
      {},
    );
    expect(statements[0].lines[0].transfer).toMatchObject({
      accountId: CARD.id,
      pair: { statement: 1 },
    });
    expect(statements[1].lines[0].transfer).toMatchObject({
      accountId: BANK.id,
      pair: { statement: 0 },
    });
  });

  it('offers to convert the other side when it is already an expense on the bank', async () => {
    const existingId = 'e0000000-0000-4000-8000-000000000003';
    const { service } = setup([
      {
        id: existingId,
        accountId: BANK.id,
        type: TransactionType.EXPENSE,
        amount: 5000,
        date: '2026-09-10',
        description: 'AMEX CARD PAYMENT',
      },
    ]);
    const { statements } = await service.preview(
      'user',
      file([{ account: { name: CARD.name }, transactions: [cardLine] }]),
      {},
    );
    expect(statements[0].lines[0].transfer).toMatchObject({
      accountId: BANK.id,
      existingTransactionId: existingId,
    });
  });

  it('applies a transfer line as one bank → card transfer, not income on the card', async () => {
    const { service, transactionsService } = setup();
    const result = await service.apply('user', {
      creates: [{ accountId: CARD.id, transferAccountId: BANK.id, ...cardLine } as any],
      updates: [],
      deletes: [],
      reconciledAccountIds: [],
    });
    expect(result).toMatchObject({ created: 1, failures: [] });
    expect(transactionsService.createBatchFromIngestion).toHaveBeenCalledWith('user', [
      expect.objectContaining({
        type: TransactionType.TRANSFER,
        accountId: BANK.id,
        transferToAccountId: CARD.id,
        amount: 5000,
      }),
    ]);
  });

  it('converts the existing bank expense into the transfer instead of adding a row', async () => {
    const existingId = 'e0000000-0000-4000-8000-000000000003';
    const { service, transactionsService, changeHistoryService } = setup([
      {
        id: existingId,
        accountId: BANK.id,
        transferToAccountId: null,
        type: TransactionType.EXPENSE,
        amount: 5000,
        date: '2026-09-10',
      },
    ]);
    const result = await service.apply('user', {
      creates: [
        {
          accountId: CARD.id,
          transferAccountId: BANK.id,
          existingTransactionId: existingId,
          ...cardLine,
        } as any,
      ],
      updates: [],
      deletes: [],
      reconciledAccountIds: [],
    });
    expect(result).toMatchObject({ created: 0, updated: 1 });
    expect(transactionsService.update).toHaveBeenCalledWith(existingId, 'user', {
      type: TransactionType.TRANSFER,
      accountId: BANK.id,
      transferToAccountId: CARD.id,
      amount: 5000,
    });
    expect(transactionsService.createBatchFromIngestion).not.toHaveBeenCalled();
    // Recorded with what it was, so the upload can be reverted.
    expect(changeHistoryService.record).toHaveBeenCalledWith(
      'user',
      'statement_sync',
      'Statement sync',
      [
        {
          entity: 'transaction',
          id: existingId,
          action: 'update',
          before: {
            accountId: BANK.id,
            transferToAccountId: null,
            type: TransactionType.EXPENSE,
            amount: 5000,
            date: '2026-09-10',
          },
        },
      ],
      expect.anything(),
    );
  });

  it('creates a new account from the file and adds its lines to it', async () => {
    const { service, transactionsService, accountRepository } = setup();
    const result = await service.apply('user', {
      newAccounts: [{ key: 'new:0', name: BANK.name, type: 'card', currency: 'INR' }],
      creates: [{ newAccountKey: 'new:0', ...bankLine } as any],
      updates: [],
      deletes: [],
      reconciledAccountIds: [],
    });
    expect(result).toMatchObject({ created: 1, accountsCreated: 1, changeSetId: 'set-1' });
    // The name is taken, so it gets a free one.
    expect(accountRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({ name: `${BANK.name} (2)`, type: 'card', currency: 'INR' }),
    );
    expect(transactionsService.createBatchFromIngestion).toHaveBeenCalledWith('user', [
      expect.objectContaining({ accountId: 'n0000000-0000-4000-8000-000000000009' }),
    ]);
  });
});

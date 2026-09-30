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
  };
  const transactionsService = {
    createBatchFromIngestion: jest.fn(async (_u: string, inputs: unknown[]) => inputs),
    update: jest.fn(async () => ({})),
  };
  const service = new StatementSyncService(
    { find: jest.fn(async () => [BANK, CARD]), update: jest.fn() } as any,
    transactionRepository as any,
    { findBestMatchingAccount: jest.fn() } as any,
    transactionsService as any,
  );
  return { service, transactionsService };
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
    const { service, transactionsService } = setup([{ id: existingId }]);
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
  });
});

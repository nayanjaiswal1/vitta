import { ChangeHistoryService } from './change-history.service';

const OLD = { id: 'old', createdAt: new Date('2026-09-01'), revertedAt: null };
const NEW = { id: 'new', createdAt: new Date('2026-09-02'), revertedAt: null };

function setup(sets: any[], ledgered: Record<string, string> = {}) {
  const changeSetRepository = {
    findOne: jest.fn(async ({ where }) => sets.find((s) => s.id === where.id) ?? null),
    find: jest.fn(async () => [...sets].sort((a, b) => b.createdAt - a.createdAt)),
    update: jest.fn(),
  };
  const transactionRepository = {
    exist: jest.fn(async () => true),
    findOne: jest.fn(async ({ where }) => ({ id: where.id, ledgerEntryId: ledgered[where.id] })),
    query: jest.fn(),
  };
  const accountRepository = { softDelete: jest.fn(), update: jest.fn(), restore: jest.fn() };
  const calls: string[] = [];
  const transactionsService = {
    remove: jest.fn(async (id: string) => calls.push(`remove ${id}`)),
    update: jest.fn(async (id: string) => calls.push(`update ${id}`)),
    restore: jest.fn(async (id: string) => calls.push(`restore ${id}`)),
  };
  const groupsService = {
    deleteSplit: jest.fn(async (_user: string, id: string) => calls.push(`unsplit ${id}`)),
  };
  const service = new ChangeHistoryService(
    changeSetRepository as any,
    accountRepository as any,
    transactionRepository as any,
    transactionsService as any,
    groupsService as any,
  );
  return { service, calls, changeSetRepository, transactionRepository };
}

describe('ChangeHistoryService.revert', () => {
  it('goes back to the state before a set: newer sets first, each in reverse order', async () => {
    const { service, calls, changeSetRepository } = setup([
      {
        ...OLD,
        summary: { created: 1, updated: 1 },
        changes: [
          { entity: 'transaction', id: 't1', action: 'create' },
          { entity: 'transaction', id: 't2', action: 'update', before: { amount: 5 } },
        ],
      },
      {
        ...NEW,
        summary: { deleted: 1 },
        changes: [{ entity: 'transaction', id: 't1', action: 'delete' }],
      },
    ]);
    const result = await service.revert('user', 'old');
    expect(calls).toEqual(['restore t1', 'update t2', 'remove t1']);
    expect(result).toEqual({
      reverted: ['new', 'old'],
      summary: { created: 1, updated: 1, deleted: 1 },
      failures: [],
    });
    expect(changeSetRepository.update).toHaveBeenCalledTimes(2);
  });

  it('stops at the first failing set and leaves it un-reverted so it can be retried', async () => {
    const { service, changeSetRepository } = setup([
      { ...OLD, changes: [{ entity: 'transaction', id: 't1', action: 'create' }] },
      { ...NEW, changes: [{ entity: 'account', id: 'a1', action: 'create' }] },
    ]);
    // The account created by the newer set has transactions (exist → true): keep it.
    const result = await service.revert('user', 'old');
    expect(result.reverted).toEqual([]);
    expect(result.failures).toMatchObject([{ changeSetId: 'new', entity: 'account', id: 'a1' }]);
    expect(changeSetRepository.update).not.toHaveBeenCalled();
  });

  it('drops the person-ledger entry of a created row before removing it', async () => {
    const { service, calls } = setup(
      [{ ...OLD, changes: [{ entity: 'transaction', id: 't1', action: 'create' }] }],
      { t1: 'entry-1' },
    );
    await service.revert('user', 'old');
    expect(calls).toEqual(['unsplit t1', 'remove t1']);
  });

  it('puts back the "verified by statement" marks', async () => {
    const before = { t1: null };
    const { service, transactionRepository } = setup([
      { ...OLD, changes: [{ entity: 'verification', id: 'at', action: 'update', before }] },
    ]);
    await service.revert('user', 'old');
    expect(transactionRepository.query).toHaveBeenCalledWith(expect.any(String), [
      JSON.stringify(before),
      'user',
      'at',
    ]);
  });

  it('refuses a set that is already reverted', async () => {
    const { service } = setup([{ ...OLD, revertedAt: new Date(), changes: [] }]);
    await expect(service.revert('user', 'old')).rejects.toThrow('already reverted');
  });
});

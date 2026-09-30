import { McpService } from './mcp.service';

describe('McpService category resolution', () => {
  const uuid = '11111111-1111-1111-1111-111111111111';

  function buildService(existing: { id: string; name: string }[] = []) {
    const categoriesService = {
      findAll: jest
        .fn()
        .mockImplementation((_userId: string, filters: { search?: string }) =>
          Promise.resolve(
            existing.filter((c) =>
              c.name.toLowerCase().includes((filters.search || '').toLowerCase()),
            ),
          ),
        ),
      create: jest
        .fn()
        .mockImplementation((_userId: string, dto: { name: string }) =>
          Promise.resolve({ id: 'created-id', name: dto.name }),
        ),
    };
    const service = new McpService(
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      categoriesService as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      { logAction: jest.fn() } as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
    );
    return { service, categoriesService };
  }

  it('passes an already-resolved UUID straight through without touching categoriesService', async () => {
    const { service, categoriesService } = buildService();
    const result = await (service as any).resolveCategoryId('user-1', uuid, 'expense');
    expect(result).toBe(uuid);
    expect(categoriesService.findAll).not.toHaveBeenCalled();
    expect(categoriesService.create).not.toHaveBeenCalled();
  });

  it('resolves a name to an existing category id (case-insensitive) instead of creating a duplicate', async () => {
    const { service, categoriesService } = buildService([{ id: 'cat-1', name: 'Groceries' }]);
    const result = await (service as any).resolveCategoryId('user-1', 'groceries', 'expense');
    expect(result).toBe('cat-1');
    expect(categoriesService.create).not.toHaveBeenCalled();
  });

  it('creates a new category when no existing one matches the name', async () => {
    const { service, categoriesService } = buildService([]);
    const result = await (service as any).resolveCategoryId(
      'user-1',
      'Household & Kitchen',
      'expense',
    );
    expect(result).toBe('created-id');
    expect(categoriesService.create).toHaveBeenCalledWith('user-1', {
      name: 'Household & Kitchen',
      type: 'expense',
    });
  });

  it('resolves both the top-level categoryId and every lineItem categoryId on a transaction', async () => {
    const { service } = buildService([{ id: 'cat-1', name: 'Groceries' }]);
    const tx: Record<string, any> = {
      type: 'expense',
      categoryId: 'Groceries',
      lineItems: [
        { amount: 10, description: 'rice', categoryId: 'Groceries' },
        { amount: 20, description: 'rope', categoryId: 'Household & Kitchen' },
      ],
    };
    await (service as any).resolveTransactionCategories('user-1', tx);
    expect(tx.categoryId).toBe('cat-1');
    expect(tx.lineItems[0].categoryId).toBe('cat-1');
    expect(tx.lineItems[1].categoryId).toBe('created-id');
  });

  it('drops undeclared fields from a transaction patch so they never reach Object.assign', async () => {
    const { service } = buildService([{ id: 'cat-1', name: 'Groceries' }]);
    const { id, patch } = await (service as any).prepareTransactionPatch('user-1', {
      id: uuid,
      categoryId: 'Groceries',
      notes: 'ok',
      userId: 'someone-else',
      deletedAt: null,
    });
    expect(id).toBe(uuid);
    expect(patch).toEqual({ categoryId: 'cat-1', notes: 'ok' });
  });

  it('refuses bulk deletes without an admin-scoped token', async () => {
    const { service } = buildService();
    await expect(
      service.transactionsBulkApply('user-1', { deleteIds: [uuid] }, {
        permissions: ['write'],
      } as any),
    ).rejects.toThrow('admin');
  });
});

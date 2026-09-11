import { BudgetsService } from './budgets.service';
import { BadRequestException } from '@nestjs/common';
import { BudgetScope, RecurrencePeriod } from '@database/entities';

describe('BudgetsService.create', () => {
  const budgetRepository = {
    create: jest.fn((data: any) => data),
    save: jest.fn(async (budget: any) => ({ id: 'budget-1', ...budget })),
    findOne: jest.fn(async () => ({
      id: 'budget-1',
      scope: BudgetScope.CATEGORY,
      userId: 'user-1',
    })),
  };
  const transactionRepository = { find: jest.fn(async () => []) };
  const categoryRepository = {};
  const auditService = { createAuditLog: jest.fn(async () => undefined) };
  const cacheService = {};

  const service = new BudgetsService(
    budgetRepository as any,
    transactionRepository as any,
    categoryRepository as any,
    undefined,
    undefined,
    auditService as any,
    cacheService as any,
  );

  beforeEach(() => jest.clearAllMocks());

  it('maps the DTO "type" field to the entity\'s "scope" column instead of dropping it', async () => {
    await service.create('user-1', {
      name: 'Groceries',
      amount: 500,
      period: RecurrencePeriod.MONTHLY,
      type: BudgetScope.CATEGORY,
      categoryId: 'cat-1',
      startDate: '2026-01-01',
    } as any);

    const created = budgetRepository.create.mock.calls[0][0];
    expect(created.scope).toBe(BudgetScope.CATEGORY);
    expect(created.type).toBeUndefined();
  });

  it('rejects a non-overall scope with no matching *Id instead of hitting the DB CHECK constraint', async () => {
    await expect(
      service.create('user-1', {
        name: 'Groceries',
        amount: 500,
        period: RecurrencePeriod.MONTHLY,
        type: BudgetScope.CATEGORY,
        startDate: '2026-01-01',
      } as any),
    ).rejects.toThrow(BadRequestException);
    expect(budgetRepository.save).not.toHaveBeenCalled();
  });

  it('returns the existing budget instead of creating a duplicate when idempotencyKey repeats', async () => {
    budgetRepository.findOne.mockResolvedValueOnce({
      id: 'budget-existing',
      scope: BudgetScope.OVERALL,
      userId: 'user-1',
    });

    await service.create('user-1', {
      name: 'Overall',
      amount: 1000,
      period: RecurrencePeriod.MONTHLY,
      type: BudgetScope.OVERALL,
      startDate: '2026-01-01',
      idempotencyKey: 'plan-2026-01',
    } as any);

    expect(budgetRepository.create).not.toHaveBeenCalled();
    expect(budgetRepository.save).not.toHaveBeenCalled();
  });

  it('maps alertThreshold to alertThresholdPercent', async () => {
    await service.create('user-1', {
      name: 'Overall',
      amount: 1000,
      period: RecurrencePeriod.MONTHLY,
      type: BudgetScope.OVERALL,
      startDate: '2026-01-01',
      alertThreshold: 90,
    } as any);

    const created = budgetRepository.create.mock.calls[0][0];
    expect(created.alertThresholdPercent).toBe(90);
    expect(created.alertThreshold).toBeUndefined();
  });

  // Regression coverage for the MCP budget_create bug: "type" was read before being
  // validated, then string-interpolated into the error ("undefinedId", "expenseId")
  // with no payload able to satisfy it.
  it('creates a budget from the minimal payload (name, amount, period, categoryId) with no type field', async () => {
    await service.create('user-1', {
      name: 'Groceries',
      amount: 500,
      period: RecurrencePeriod.MONTHLY,
      categoryId: 'cat-1',
      startDate: '2026-01-01',
    } as any);

    const created = budgetRepository.create.mock.calls[0][0];
    expect(created.scope).toBe(BudgetScope.CATEGORY);
    expect(budgetRepository.save).toHaveBeenCalled();
  });

  it('rejects a type that is not a real BudgetScope with a clean message instead of "{type}Id"', async () => {
    await expect(
      service.create('user-1', {
        name: 'Groceries',
        amount: 500,
        period: RecurrencePeriod.MONTHLY,
        type: 'expense',
        categoryId: 'cat-1',
        startDate: '2026-01-01',
      } as any),
    ).rejects.toThrow(
      'type "expense" is invalid — must be one of: overall, category, tag, account, group',
    );
    expect(budgetRepository.save).not.toHaveBeenCalled();
  });

  it('rejects a missing required field by name instead of hitting the DB', async () => {
    await expect(
      service.create('user-1', {
        amount: 500,
        period: RecurrencePeriod.MONTHLY,
        startDate: '2026-01-01',
      } as any),
    ).rejects.toThrow('name is required');
    expect(budgetRepository.save).not.toHaveBeenCalled();
  });
});

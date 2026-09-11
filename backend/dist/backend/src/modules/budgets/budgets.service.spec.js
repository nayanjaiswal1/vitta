"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const budgets_service_1 = require("./budgets.service");
const common_1 = require("@nestjs/common");
const entities_1 = require("../../database/entities");
describe('BudgetsService.create', () => {
    const budgetRepository = {
        create: jest.fn((data) => data),
        save: jest.fn(async (budget) => ({ id: 'budget-1', ...budget })),
        findOne: jest.fn(async ({ where } = {}) => where?.id ? { id: where.id, scope: entities_1.BudgetScope.CATEGORY, userId: where.userId } : null),
    };
    const transactionRepository = { find: jest.fn(async () => []) };
    const categoryRepository = {};
    const accountRepository = { findOne: jest.fn(async () => undefined) };
    const userRepository = { findOne: jest.fn(async () => undefined) };
    const auditService = { createAuditLog: jest.fn(async () => undefined) };
    const cacheService = {};
    const service = new budgets_service_1.BudgetsService(budgetRepository, transactionRepository, categoryRepository, accountRepository, userRepository, undefined, undefined, auditService, cacheService);
    beforeEach(() => jest.clearAllMocks());
    it('maps the DTO "type" field to the entity\'s "scope" column instead of dropping it', async () => {
        await service.create('user-1', {
            name: 'Groceries',
            amount: 500,
            period: entities_1.RecurrencePeriod.MONTHLY,
            type: entities_1.BudgetScope.CATEGORY,
            categoryId: 'cat-1',
            startDate: '2026-01-01',
        });
        const created = budgetRepository.create.mock.calls[0][0];
        expect(created.scope).toBe(entities_1.BudgetScope.CATEGORY);
        expect(created.type).toBeUndefined();
    });
    it('rejects a non-overall scope with no matching *Id instead of hitting the DB CHECK constraint', async () => {
        await expect(service.create('user-1', {
            name: 'Groceries',
            amount: 500,
            period: entities_1.RecurrencePeriod.MONTHLY,
            type: entities_1.BudgetScope.CATEGORY,
            startDate: '2026-01-01',
        })).rejects.toThrow(common_1.BadRequestException);
        expect(budgetRepository.save).not.toHaveBeenCalled();
    });
    it('returns the existing budget instead of creating a duplicate when idempotencyKey repeats', async () => {
        budgetRepository.findOne.mockResolvedValueOnce({
            id: 'budget-existing',
            scope: entities_1.BudgetScope.OVERALL,
            userId: 'user-1',
        });
        await service.create('user-1', {
            name: 'Overall',
            amount: 1000,
            period: entities_1.RecurrencePeriod.MONTHLY,
            type: entities_1.BudgetScope.OVERALL,
            startDate: '2026-01-01',
            idempotencyKey: 'plan-2026-01',
        });
        expect(budgetRepository.create).not.toHaveBeenCalled();
        expect(budgetRepository.save).not.toHaveBeenCalled();
    });
    it('rejects a second active budget for the same scope and period instead of forking the numbers', async () => {
        budgetRepository.findOne.mockResolvedValueOnce({
            id: 'budget-existing',
            name: 'Overall',
            scope: entities_1.BudgetScope.OVERALL,
            userId: 'user-1',
        });
        await expect(service.create('user-1', {
            name: 'Overall (again)',
            amount: 2000,
            period: entities_1.RecurrencePeriod.MONTHLY,
            type: entities_1.BudgetScope.OVERALL,
            startDate: '2026-01-01',
        })).rejects.toThrow(common_1.ConflictException);
        expect(budgetRepository.save).not.toHaveBeenCalled();
    });
    it('maps alertThreshold to alertThresholdPercent', async () => {
        await service.create('user-1', {
            name: 'Overall',
            amount: 1000,
            period: entities_1.RecurrencePeriod.MONTHLY,
            type: entities_1.BudgetScope.OVERALL,
            startDate: '2026-01-01',
            alertThreshold: 90,
        });
        const created = budgetRepository.create.mock.calls[0][0];
        expect(created.alertThresholdPercent).toBe(90);
        expect(created.alertThreshold).toBeUndefined();
    });
    it('creates a budget from the minimal payload (name, amount, period, categoryId) with no type field', async () => {
        await service.create('user-1', {
            name: 'Groceries',
            amount: 500,
            period: entities_1.RecurrencePeriod.MONTHLY,
            categoryId: 'cat-1',
            startDate: '2026-01-01',
        });
        const created = budgetRepository.create.mock.calls[0][0];
        expect(created.scope).toBe(entities_1.BudgetScope.CATEGORY);
        expect(budgetRepository.save).toHaveBeenCalled();
    });
    it('rejects a type that is not a real BudgetScope with a clean message instead of "{type}Id"', async () => {
        await expect(service.create('user-1', {
            name: 'Groceries',
            amount: 500,
            period: entities_1.RecurrencePeriod.MONTHLY,
            type: 'expense',
            categoryId: 'cat-1',
            startDate: '2026-01-01',
        })).rejects.toThrow('type "expense" is invalid — must be one of: overall, category, tag, account, group');
        expect(budgetRepository.save).not.toHaveBeenCalled();
    });
    it('rejects a missing required field by name instead of hitting the DB', async () => {
        await expect(service.create('user-1', {
            amount: 500,
            period: entities_1.RecurrencePeriod.MONTHLY,
            startDate: '2026-01-01',
        })).rejects.toThrow('name is required');
        expect(budgetRepository.save).not.toHaveBeenCalled();
    });
});
//# sourceMappingURL=budgets.service.spec.js.map
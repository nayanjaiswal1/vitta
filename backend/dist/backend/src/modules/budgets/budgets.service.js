"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BudgetsService = void 0;
const common_1 = require("@nestjs/common");
const date_window_1 = require("../transactions/date-window");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const entities_1 = require("../../database/entities");
const notifications_gateway_1 = require("../notifications/notifications.gateway");
const subscriptions_service_1 = require("../subscriptions/subscriptions.service");
const audit_service_1 = require("../audit/audit.service");
const entities_2 = require("../../database/entities");
const cache_service_1 = require("../../common/services/cache.service");
const pagination_1 = require("../../common/utils/pagination");
let BudgetsService = class BudgetsService {
    constructor(budgetRepository, transactionRepository, categoryRepository, accountRepository, userRepository, notificationsGateway, subscriptionsService, auditService, cacheService) {
        this.budgetRepository = budgetRepository;
        this.transactionRepository = transactionRepository;
        this.categoryRepository = categoryRepository;
        this.accountRepository = accountRepository;
        this.userRepository = userRepository;
        this.notificationsGateway = notificationsGateway;
        this.subscriptionsService = subscriptionsService;
        this.auditService = auditService;
        this.cacheService = cacheService;
    }
    async duplicateToNextMonth(id, userId) {
        const b = await this.budgetRepository.findOne({ where: { id, userId } });
        if (!b)
            throw new common_1.NotFoundException('Budget not found');
        const shift = (value) => {
            const [y, m, d] = String(value).slice(0, 10).split('-').map(Number);
            const nextLast = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
            const wasMonthEnd = d === new Date(Date.UTC(y, m, 0)).getUTCDate();
            return new Date(Date.UTC(y, m, wasMonthEnd ? nextLast : Math.min(d, nextLast)))
                .toISOString()
                .slice(0, 10);
        };
        return this.create(userId, {
            name: b.name,
            amount: Number(b.amount),
            period: b.period,
            type: b.scope,
            startDate: shift(b.startDate),
            endDate: b.endDate ? shift(b.endDate) : undefined,
            currency: b.currency,
            categoryId: b.categoryId ?? undefined,
            tagId: b.tagId ?? undefined,
            accountId: b.accountId ?? undefined,
            groupId: b.ledgerGroupId ?? undefined,
            alertEnabled: b.alertEnabled,
            alertThreshold: b.alertThresholdPercent,
            notes: b.notes ?? undefined,
        });
    }
    async create(userId, createDto) {
        if (createDto.idempotencyKey) {
            const existing = await this.budgetRepository.findOne({
                where: { userId, idempotencyKey: createDto.idempotencyKey },
            });
            if (existing)
                return this.findOne(existing.id, userId);
        }
        if (this.subscriptionsService) {
            const hasReachedLimit = await this.subscriptionsService.checkUsageLimit(userId, 'maxBudgets');
            if (hasReachedLimit) {
                const subscription = await this.subscriptionsService.getCurrentSubscription(userId);
                const limit = subscription.limits.maxBudgets;
                throw new common_1.ForbiddenException(`You have reached your budgets limit of ${limit}. Upgrade your plan to add more.`);
            }
        }
        const { type, groupId, alertThreshold, ...rest } = createDto;
        for (const field of ['name', 'amount', 'period', 'startDate']) {
            if (rest[field] == null) {
                throw new common_1.BadRequestException(`${field} is required`);
            }
        }
        const scopeIdField = {
            [entities_1.BudgetScope.CATEGORY]: rest.categoryId,
            [entities_1.BudgetScope.TAG]: rest.tagId,
            [entities_1.BudgetScope.ACCOUNT]: rest.accountId,
            [entities_1.BudgetScope.GROUP]: groupId,
        };
        let scope;
        if (type !== undefined) {
            if (!Object.values(entities_1.BudgetScope).includes(type)) {
                throw new common_1.BadRequestException(`type "${type}" is invalid — must be one of: ${Object.values(entities_1.BudgetScope).join(', ')}`);
            }
            scope = type;
        }
        else {
            scope =
                Object.keys(scopeIdField).find((s) => scopeIdField[s]) ??
                    entities_1.BudgetScope.OVERALL;
        }
        if (scope !== entities_1.BudgetScope.OVERALL && !scopeIdField[scope]) {
            throw new common_1.BadRequestException(`type "${scope}" requires ${scope}Id`);
        }
        const duplicateWhere = {
            userId,
            isActive: true,
            scope,
            startDate: rest.startDate,
        };
        if (scope === entities_1.BudgetScope.CATEGORY)
            duplicateWhere.categoryId = rest.categoryId;
        if (scope === entities_1.BudgetScope.TAG)
            duplicateWhere.tagId = rest.tagId;
        if (scope === entities_1.BudgetScope.ACCOUNT)
            duplicateWhere.accountId = rest.accountId;
        if (scope === entities_1.BudgetScope.GROUP)
            duplicateWhere.ledgerGroupId = groupId;
        const duplicate = await this.budgetRepository.findOne({ where: duplicateWhere });
        if (duplicate) {
            throw new common_1.ConflictException(`An active "${duplicate.name}" budget already covers this period — edit it instead of creating another.`);
        }
        let currency = rest.currency;
        if (!currency && rest.accountId) {
            const account = await this.accountRepository.findOne({
                where: { id: rest.accountId, userId },
            });
            currency = account?.currency;
        }
        if (!currency) {
            const user = await this.userRepository.findOne({ where: { id: userId } });
            currency = user?.currency;
        }
        const budget = this.budgetRepository.create({
            ...rest,
            currency,
            scope,
            ledgerGroupId: groupId,
            alertThresholdPercent: alertThreshold,
            userId,
        });
        const saved = await this.budgetRepository.save(budget);
        if (this.subscriptionsService) {
            await this.subscriptionsService.incrementUsage(userId, 'budgets', 1);
        }
        await this.auditService.createAuditLog({
            userId,
            action: entities_2.AuditAction.CREATE,
            entityType: 'Budget',
            entityId: saved.id,
            newValues: { name: saved.name, amount: saved.amount, scope: saved.scope },
            description: `Created budget: ${saved.name} ($${saved.amount})`,
        });
        return this.findOne(saved.id, userId);
    }
    async findAll(userId, filters) {
        const isActive = filters?.isActive ?? true;
        let queryBuilder = this.budgetRepository
            .createQueryBuilder('budget')
            .leftJoinAndSelect('budget.category', 'category')
            .where('budget.userId = :userId', { userId });
        if (isActive !== undefined) {
            queryBuilder = queryBuilder.andWhere('budget.isActive = :isActive', { isActive });
        }
        if (filters?.categoryId) {
            queryBuilder = queryBuilder.andWhere('budget.categoryId = :categoryId', {
                categoryId: filters.categoryId,
            });
        }
        if (filters?.search) {
            queryBuilder = queryBuilder.andWhere('(budget.name ILIKE :search OR category.name ILIKE :search)', { search: `%${filters.search}%` });
        }
        queryBuilder.orderBy('budget.createdAt', 'DESC');
        if (filters?.limit || filters?.offset) {
            (0, pagination_1.applyOffsetPagination)(queryBuilder, { limit: filters.limit, offset: filters.offset });
        }
        const budgets = await queryBuilder.getMany();
        const spentMap = await this.calculateBudgetsSpentBatch(budgets);
        return budgets.map((budget) => ({
            ...budget,
            spent: spentMap.get(budget.id) || 0,
        }));
    }
    async findActive(userId) {
        const now = new Date();
        const budgets = await this.budgetRepository.find({
            where: {
                userId,
                startDate: (0, typeorm_2.LessThanOrEqual)(now),
                endDate: (0, typeorm_2.MoreThanOrEqual)(now),
            },
            order: { createdAt: 'DESC' },
        });
        const spentMap = await this.calculateBudgetsSpentBatch(budgets);
        return budgets.map((budget) => ({
            ...budget,
            spent: spentMap.get(budget.id) || 0,
        }));
    }
    async findOne(id, userId) {
        const budget = await this.budgetRepository.findOne({
            where: { id, userId },
        });
        if (!budget) {
            throw new common_1.NotFoundException('Budget not found');
        }
        const spent = await this.calculateBudgetSpent(budget);
        return { ...budget, spent };
    }
    async update(id, userId, updateDto) {
        const budget = await this.findOne(id, userId);
        const oldValues = { name: budget.name, amount: budget.amount, type: budget.scope };
        const { alertThreshold, ...rest } = updateDto;
        Object.assign(budget, rest);
        if (alertThreshold !== undefined)
            budget.alertThresholdPercent = alertThreshold;
        const saved = await this.budgetRepository.save(budget);
        await this.auditService.createAuditLog({
            userId,
            action: entities_2.AuditAction.UPDATE,
            entityType: 'Budget',
            entityId: saved.id,
            oldValues,
            newValues: { name: saved.name, amount: saved.amount, scope: saved.scope },
            description: `Updated budget: ${saved.name}`,
        });
        return saved;
    }
    async remove(id, userId) {
        const budget = await this.findOne(id, userId);
        const budgetName = budget.name;
        budget.isActive = false;
        const result = await this.budgetRepository.save(budget);
        if (this.subscriptionsService) {
            await this.subscriptionsService.incrementUsage(userId, 'budgets', -1);
        }
        await this.auditService.createAuditLog({
            userId,
            action: entities_2.AuditAction.DELETE,
            entityType: 'Budget',
            entityId: result.id,
            newValues: { name: budgetName, isActive: false },
            description: `Deleted budget: ${budgetName}`,
        });
        return result;
    }
    async updateSpentAmount(budgetId) {
        const budget = await this.budgetRepository.findOne({
            where: { id: budgetId },
        });
        if (!budget) {
            return null;
        }
        const spent = await this.calculateBudgetSpent(budget);
        await this.checkAndSendBudgetAlert(budget, spent);
        return { ...budget, spent };
    }
    async updateAllBudgetSpending(userId) {
        const budgets = await this.findActive(userId);
        for (const budget of budgets) {
            await this.updateSpentAmount(budget.id);
        }
    }
    async checkBudgetAlerts(userId) {
        const budgets = await this.findActive(userId);
        const alerts = [];
        for (const budget of budgets) {
            if (budget.alertEnabled) {
                const spent = budget.spent || 0;
                const percentage = (spent / budget.amount) * 100;
                if (percentage >= budget.alertThresholdPercent) {
                    alerts.push({
                        budgetId: budget.id,
                        budgetName: budget.name,
                        spent,
                        amount: budget.amount,
                        percentage: percentage.toFixed(1),
                        exceeded: percentage >= 100,
                    });
                }
            }
        }
        return alerts;
    }
    async getBudgetSummary(userId) {
        const budgets = await this.findActive(userId);
        let totalBudgeted = 0;
        let totalSpent = 0;
        let overdraftCount = 0;
        for (const budget of budgets) {
            totalBudgeted += budget.amount;
            totalSpent += budget.spent;
            if (budget.spent > budget.amount) {
                overdraftCount++;
            }
        }
        return {
            totalBudgets: budgets.length,
            totalBudgeted,
            totalSpent,
            remaining: totalBudgeted - totalSpent,
            overdraftCount,
            budgets: budgets.map((b) => ({
                id: b.id,
                name: b.name,
                amount: b.amount,
                spent: b.spent,
                remaining: b.amount - b.spent,
                percentage: ((b.spent / b.amount) * 100).toFixed(1),
                isOverBudget: b.spent > b.amount,
            })),
        };
    }
    async getMonthlySummaries(userId, year = new Date().getFullYear()) {
        const startOfYear = new Date(year, 0, 1);
        const endOfYear = new Date(year, 11, 31, 23, 59, 59);
        const budgets = await this.budgetRepository.find({
            where: {
                userId,
                isActive: true,
                startDate: (0, typeorm_2.Between)(startOfYear, endOfYear),
            },
            order: { startDate: 'ASC' },
        });
        const spentMap = await this.calculateBudgetsSpentBatch(budgets);
        const budgetsWithSpent = budgets.map((budget) => ({
            ...budget,
            spent: spentMap.get(budget.id) || 0,
        }));
        const monthlyGroups = new Map();
        budgetsWithSpent.forEach((budget) => {
            const date = new Date(budget.startDate);
            const key = `${date.getFullYear()}-${date.getMonth()}`;
            if (!monthlyGroups.has(key)) {
                monthlyGroups.set(key, {
                    month: date.getMonth(),
                    year: date.getFullYear(),
                    totalBudget: 0,
                    totalSpent: 0,
                    budgetCount: 0,
                    overBudgetCount: 0,
                });
            }
            const group = monthlyGroups.get(key);
            group.totalBudget += Number(budget.amount);
            group.totalSpent += budget.spent;
            group.budgetCount++;
            if (budget.spent > Number(budget.amount)) {
                group.overBudgetCount++;
            }
        });
        return Array.from(monthlyGroups.values()).sort((a, b) => {
            if (a.year !== b.year)
                return b.year - a.year;
            return b.month - a.month;
        });
    }
    async getBudgetsByMonth(userId, year, month) {
        const startOfMonth = new Date(year, month, 1);
        const endOfMonth = new Date(year, month + 1, 0, 23, 59, 59);
        const budgets = await this.budgetRepository.find({
            where: {
                userId,
                isActive: true,
                startDate: (0, typeorm_2.Between)(startOfMonth, endOfMonth),
            },
            order: { amount: 'DESC' },
        });
        const spentMap = await this.calculateBudgetsSpentBatch(budgets);
        const budgetsWithSpent = budgets.map((budget) => {
            const spent = spentMap.get(budget.id) || 0;
            return {
                ...budget,
                spent,
                percentage: (spent / Number(budget.amount)) * 100,
                remaining: Number(budget.amount) - spent,
                isOverBudget: spent > Number(budget.amount),
            };
        });
        const categoryIds = budgetsWithSpent
            .filter((b) => b.scope === 'category' && b.categoryId)
            .map((b) => b.categoryId);
        const categoriesMap = new Map();
        if (categoryIds.length > 0) {
            const categories = await this.categoryRepository.find({
                where: { id: (0, typeorm_2.In)(categoryIds) },
            });
            categories.forEach((c) => categoriesMap.set(c.id, c));
        }
        return budgetsWithSpent.map((budget) => {
            const category = budget.categoryId ? categoriesMap.get(budget.categoryId) : null;
            return {
                ...budget,
                category: category
                    ? { name: category.name, icon: category.icon, color: category.color }
                    : null,
            };
        });
    }
    async getBudgetsByYear(userId, year) {
        const startOfYear = new Date(year, 0, 1);
        const endOfYear = new Date(year, 11, 31, 23, 59, 59);
        const budgets = await this.budgetRepository.find({
            where: {
                userId,
                startDate: (0, typeorm_2.Between)(startOfYear, endOfYear),
            },
            order: { startDate: 'DESC' },
        });
        const spentMap = await this.calculateBudgetsSpentBatch(budgets);
        const budgetsWithSpent = budgets.map((budget) => {
            const spent = spentMap.get(budget.id) || 0;
            return {
                ...budget,
                spent,
                percentage: (spent / Number(budget.amount)) * 100,
                remaining: Number(budget.amount) - spent,
                isOverBudget: spent > Number(budget.amount),
            };
        });
        return budgetsWithSpent;
    }
    async checkAndSendBudgetAlert(budget, spent) {
        if (!budget.alertEnabled) {
            return;
        }
        const percentage = (spent / Number(budget.amount)) * 100;
        const roundedPercentage = Math.floor(percentage);
        const cacheKey = `budget:alert:${budget.id}`;
        const lastAlertedPercentage = (await this.cacheService.get(cacheKey)) || 0;
        if (roundedPercentage >= budget.alertThresholdPercent &&
            roundedPercentage > lastAlertedPercentage) {
            await this.cacheService.set(cacheKey, roundedPercentage, 60 * 60 * 24 * 90);
            let message;
            if (percentage >= 100) {
                message = `You have exceeded your "${budget.name}" budget by $${(spent - Number(budget.amount)).toFixed(2)}`;
            }
            else {
                message = `You have reached ${roundedPercentage}% of your "${budget.name}" budget ($${spent.toFixed(2)} of $${Number(budget.amount).toFixed(2)})`;
            }
            if (this.notificationsGateway) {
                await this.notificationsGateway.broadcastNotification(budget.userId, {
                    title: percentage >= 100 ? 'Budget Exceeded!' : 'Budget Alert',
                    message,
                    type: entities_1.NotificationKind.BUDGET_ALERT,
                    data: {
                        budgetId: budget.id,
                        budgetName: budget.name,
                        percentage: roundedPercentage,
                        spent: spent,
                        amount: Number(budget.amount),
                        exceeded: percentage >= 100,
                    },
                    link: `/budgets/${budget.id}`,
                });
            }
        }
    }
    async calculateBudgetsSpentBatch(budgets) {
        const spentMap = new Map();
        if (budgets.length === 0)
            return spentMap;
        const userId = budgets[0].userId;
        const from = (budget) => (0, date_window_1.countedFrom)(this.transactionRepository.manager, userId, budget.startDate);
        const categoryBudgets = budgets.filter((b) => b.scope === 'category' && b.categoryId);
        const tagBudgets = budgets.filter((b) => b.scope === 'tag' && b.tagId);
        const overallBudgets = budgets.filter((b) => b.scope !== 'category' && b.scope !== 'tag');
        const categoryPromises = categoryBudgets.map(async (budget) => {
            const result = await this.transactionRepository.query(`
        SELECT COALESCE(SUM(amt), 0) AS total FROM (
          SELECT t.amount AS amt
          FROM transactions t
          WHERE t.user_id = $1
            AND t.type = 'expense'
            AND t.category_id = $2
            AND t.date >= $3
            AND t.date <= $4
            AND t.deleted_at IS NULL
            AND NOT EXISTS (
              SELECT 1 FROM transaction_line_items li WHERE li.transaction_id = t.id
            )
          UNION ALL
          SELECT li.amount AS amt
          FROM transaction_line_items li
          INNER JOIN transactions t ON t.id = li.transaction_id
          WHERE t.user_id = $1
            AND t.type = 'expense'
            AND li.category_id = $2
            AND t.date >= $3
            AND t.date <= $4
            AND t.deleted_at IS NULL
        ) sub
        `, [userId, budget.categoryId, await from(budget), budget.endDate]);
            const total = result?.[0]?.total;
            return { budgetId: budget.id, spent: total ? Number(total) : 0 };
        });
        const tagPromises = tagBudgets.map(async (budget) => {
            const result = await this.transactionRepository
                .createQueryBuilder('t')
                .innerJoin('t.tagLinks', 'tagLink')
                .select('SUM(CAST(t.amount AS DECIMAL))', 'total')
                .where('t.userId = :userId', { userId })
                .andWhere('t.type = :type', { type: entities_1.TransactionType.EXPENSE })
                .andWhere('tagLink.tagId = :tagId', { tagId: budget.tagId })
                .andWhere('t.date >= :startDate', { startDate: await from(budget) })
                .andWhere('t.date <= :endDate', { endDate: budget.endDate })
                .andWhere('t.deletedAt IS NULL')
                .getRawOne();
            return { budgetId: budget.id, spent: result?.total ? Number(result.total) : 0 };
        });
        const overallPromises = overallBudgets.map(async (budget) => {
            const result = await this.transactionRepository
                .createQueryBuilder('t')
                .select('COALESCE(SUM(t.amount), 0)', 'total')
                .where('t.userId = :userId', { userId })
                .andWhere('t.type = :type', { type: entities_1.TransactionType.EXPENSE })
                .andWhere('t.date >= :startDate', { startDate: await from(budget) })
                .andWhere('t.date <= :endDate', { endDate: budget.endDate })
                .getRawOne();
            return { budgetId: budget.id, spent: Number(result?.total) || 0 };
        });
        const allResults = await Promise.all([...categoryPromises, ...tagPromises, ...overallPromises]);
        allResults.forEach((result) => {
            spentMap.set(result.budgetId, result.spent);
        });
        return spentMap;
    }
    async calculateBudgetSpent(budget) {
        return (await this.calculateBudgetsSpentBatch([budget])).get(budget.id) ?? 0;
    }
};
exports.BudgetsService = BudgetsService;
exports.BudgetsService = BudgetsService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.Budget)),
    __param(1, (0, typeorm_1.InjectRepository)(entities_1.Transaction)),
    __param(2, (0, typeorm_1.InjectRepository)(entities_1.Category)),
    __param(3, (0, typeorm_1.InjectRepository)(entities_1.Account)),
    __param(4, (0, typeorm_1.InjectRepository)(entities_1.User)),
    __param(5, (0, common_1.Optional)()),
    __param(6, (0, common_1.Optional)()),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        notifications_gateway_1.NotificationsGateway,
        subscriptions_service_1.SubscriptionsService,
        audit_service_1.AuditService,
        cache_service_1.CacheService])
], BudgetsService);

import { Injectable, NotFoundException, ForbiddenException, Optional } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, LessThanOrEqual, MoreThanOrEqual, In } from 'typeorm';
import {
  Budget,
  Transaction,
  NotificationType,
  TransactionType,
  Category,
} from '@database/entities';
import { CreateBudgetDto, UpdateBudgetDto } from './dto/budget.dto';
import { NotificationsGateway } from '@modules/notifications/notifications.gateway';
import { SubscriptionsService } from '@modules/subscriptions/subscriptions.service';
import { AuditService } from '../audit/audit.service';
import { AuditAction } from '@database/entities/audit-log.entity';
import { CacheService } from '@common/services/cache.service';

@Injectable()
export class BudgetsService {
  constructor(
    @InjectRepository(Budget)
    private budgetRepository: Repository<Budget>,
    @InjectRepository(Transaction)
    private transactionRepository: Repository<Transaction>,
    @InjectRepository(Category)
    private categoryRepository: Repository<Category>,
    @Optional() private notificationsGateway: NotificationsGateway,
    @Optional() private subscriptionsService: SubscriptionsService,
    private auditService: AuditService,
    private cacheService: CacheService,
  ) {}

  async create(userId: string, createDto: CreateBudgetDto) {
    // Check usage limit
    if (this.subscriptionsService) {
      const hasReachedLimit = await this.subscriptionsService.checkUsageLimit(userId, 'maxBudgets');
      if (hasReachedLimit) {
        const subscription = await this.subscriptionsService.getCurrentSubscription(userId);
        const limit = subscription.limits.maxBudgets;
        throw new ForbiddenException(
          `You have reached your budgets limit of ${limit}. Upgrade your plan to add more.`,
        );
      }
    }

    const budget = this.budgetRepository.create({
      ...createDto,
      userId,
    });

    const saved = await this.budgetRepository.save(budget);

    // Increment usage tracking
    if (this.subscriptionsService) {
      await this.subscriptionsService.incrementUsage(userId, 'budgets', 1);
    }

    // Audit log
    await this.auditService.createAuditLog({
      userId,
      action: AuditAction.CREATE,
      entityType: 'Budget',
      entityId: saved.id,
      newValues: { name: saved.name, amount: saved.amount, type: saved.type },
      description: `Created budget: ${saved.name} ($${saved.amount})`,
    });

    // Return budget with calculated spent amount
    return this.findOne(saved.id, userId);
  }

  async findAll(
    userId: string,
    filters?: {
      isActive?: boolean;
      search?: string;
      categoryId?: string;
      limit?: number;
      offset?: number;
    },
  ) {
    const isActive = filters?.isActive ?? true;
    const DEFAULT_LIMIT = 50;
    const MAX_LIMIT = 1000;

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
      queryBuilder = queryBuilder.andWhere(
        '(budget.name ILIKE :search OR category.name ILIKE :search)',
        { search: `%${filters.search}%` },
      );
    }

    queryBuilder.orderBy('budget.createdAt', 'DESC');

    if (filters?.limit || filters?.offset) {
      queryBuilder.take(Math.min(filters.limit || DEFAULT_LIMIT, MAX_LIMIT));
      queryBuilder.skip(filters.offset || 0);
    }

    const budgets = await queryBuilder.getMany();

    // Attach calculated spent amounts (batch optimized to prevent N+1 queries)
    const spentMap = await this.calculateBudgetsSpentBatch(budgets);
    return budgets.map((budget) => ({
      ...budget,
      spent: spentMap.get(budget.id) || 0,
    }));
  }

  async findActive(userId: string) {
    const now = new Date();
    const budgets = await this.budgetRepository.find({
      where: {
        userId,
        isActive: true,
        startDate: LessThanOrEqual(now),
        endDate: MoreThanOrEqual(now),
      },
      order: { createdAt: 'DESC' },
    });

    // Attach calculated spent amounts (batch optimized to prevent N+1 queries)
    const spentMap = await this.calculateBudgetsSpentBatch(budgets);
    return budgets.map((budget) => ({
      ...budget,
      spent: spentMap.get(budget.id) || 0,
    }));
  }

  async findOne(id: string, userId: string) {
    const budget = await this.budgetRepository.findOne({
      where: { id, userId },
    });

    if (!budget) {
      throw new NotFoundException('Budget not found');
    }

    // Attach calculated spent amount
    const spent = await this.calculateBudgetSpent(budget);
    return { ...budget, spent };
  }

  async update(id: string, userId: string, updateDto: UpdateBudgetDto) {
    const budget = await this.findOne(id, userId);

    // Store old values
    const oldValues = { name: budget.name, amount: budget.amount, type: budget.type };

    Object.assign(budget, updateDto);
    const saved = await this.budgetRepository.save(budget);

    // Audit log
    await this.auditService.createAuditLog({
      userId,
      action: AuditAction.UPDATE,
      entityType: 'Budget',
      entityId: saved.id,
      oldValues,
      newValues: { name: saved.name, amount: saved.amount, type: saved.type },
      description: `Updated budget: ${saved.name}`,
    });

    return saved;
  }

  async remove(id: string, userId: string) {
    const budget = await this.findOne(id, userId);
    const budgetName = budget.name;

    budget.isActive = false;
    const result = await this.budgetRepository.save(budget);

    // Decrement usage tracking
    if (this.subscriptionsService) {
      await this.subscriptionsService.incrementUsage(userId, 'budgets', -1);
    }

    // Audit log
    await this.auditService.createAuditLog({
      userId,
      action: AuditAction.DELETE,
      entityType: 'Budget',
      entityId: result.id,
      oldValues: { name: budgetName, isActive: true },
      newValues: { name: budgetName, isActive: false },
      description: `Deleted budget: ${budgetName}`,
    });

    return result;
  }

  async updateSpentAmount(budgetId: string) {
    const budget = await this.budgetRepository.findOne({
      where: { id: budgetId },
    });

    if (!budget) {
      return null;
    }

    // Calculate spent amount
    const spent = await this.calculateBudgetSpent(budget);

    // Check and send budget alert if threshold exceeded
    await this.checkAndSendBudgetAlert(budget, spent);

    return { ...budget, spent };
  }

  async updateAllBudgetSpending(userId: string) {
    const budgets = await this.findActive(userId);
    for (const budget of budgets) {
      await this.updateSpentAmount(budget.id);
    }
  }

  async checkBudgetAlerts(userId: string) {
    const budgets = await this.findActive(userId);
    const alerts = [];

    for (const budget of budgets) {
      if (budget.alertEnabled) {
        // budget.spent is already attached by findActive
        const spent = (budget as Budget & { spent: number }).spent || 0;
        const percentage = (spent / budget.amount) * 100;
        if (percentage >= budget.alertThreshold) {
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

  async getBudgetSummary(userId: string) {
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

  async getMonthlySummaries(userId: string, year: number = new Date().getFullYear()) {
    const startOfYear = new Date(year, 0, 1);
    const endOfYear = new Date(year, 11, 31, 23, 59, 59);

    const budgets = await this.budgetRepository.find({
      where: {
        userId,
        startDate: Between(startOfYear, endOfYear),
      },
      order: { startDate: 'ASC' },
    });

    // Batch calculate spent amounts (optimized to prevent N+1 queries)
    const spentMap = await this.calculateBudgetsSpentBatch(budgets);

    const budgetsWithSpent = budgets.map((budget) => ({
      ...budget,
      spent: spentMap.get(budget.id) || 0,
    }));

    const monthlyGroups = new Map<
      string,
      {
        month: number;
        year: number;
        totalBudget: number;
        totalSpent: number;
        budgetCount: number;
        overBudgetCount: number;
      }
    >();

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
      if (a.year !== b.year) return b.year - a.year;
      return b.month - a.month; // Descending order
    });
  }

  async getBudgetsByMonth(userId: string, year: number, month: number) {
    const startOfMonth = new Date(year, month, 1);
    const endOfMonth = new Date(year, month + 1, 0, 23, 59, 59);

    const budgets = await this.budgetRepository.find({
      where: {
        userId,
        startDate: Between(startOfMonth, endOfMonth),
      },
      order: { amount: 'DESC' },
    });

    // Batch calculate spent amounts (optimized to prevent N+1 queries)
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

    // Fetch categories for icons
    const categoryIds = budgetsWithSpent
      .filter((b) => b.type === 'category' && b.categoryId)
      .map((b) => b.categoryId);

    const categoriesMap = new Map<string, Category>();
    if (categoryIds.length > 0) {
      const categories = await this.categoryRepository.find({
        where: { id: In(categoryIds) },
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

  async getBudgetsByYear(userId: string, year: number) {
    const startOfYear = new Date(year, 0, 1);
    const endOfYear = new Date(year, 11, 31, 23, 59, 59);

    const budgets = await this.budgetRepository.find({
      where: {
        userId,
        startDate: Between(startOfYear, endOfYear),
      },
      order: { startDate: 'DESC' },
    });

    const budgetsWithSpent = await Promise.all(
      budgets.map(async (budget) => {
        const spent = await this.calculateBudgetSpent(budget);
        return {
          ...budget,
          spent,
          percentage: (spent / Number(budget.amount)) * 100,
          remaining: Number(budget.amount) - spent,
          isOverBudget: spent > Number(budget.amount),
        };
      }),
    );

    return budgetsWithSpent;
  }

  private async checkAndSendBudgetAlert(budget: Budget, spent: number) {
    if (!budget.alertEnabled) {
      return;
    }

    const percentage = (spent / Number(budget.amount)) * 100;
    const roundedPercentage = Math.floor(percentage);

    // Check if we've already alerted at this percentage level (from Redis)
    // Use Redis to track alert state across multiple server instances
    const cacheKey = `budget:alert:${budget.id}`;
    const lastAlertedPercentage = (await this.cacheService.get<number>(cacheKey)) || 0;

    if (roundedPercentage >= budget.alertThreshold && roundedPercentage > lastAlertedPercentage) {
      // Update tracking in Redis with 90-day TTL (budgets are typically monthly/quarterly)
      await this.cacheService.set(cacheKey, roundedPercentage, 60 * 60 * 24 * 90);

      // Determine alert message based on severity
      let message: string;
      if (percentage >= 100) {
        message = `You have exceeded your "${budget.name}" budget by $${(spent - Number(budget.amount)).toFixed(2)}`;
      } else {
        message = `You have reached ${roundedPercentage}% of your "${budget.name}" budget ($${spent.toFixed(2)} of $${Number(budget.amount).toFixed(2)})`;
      }

      // Send real-time notification (only if WebSocket is enabled)
      if (this.notificationsGateway) {
        await this.notificationsGateway.broadcastNotification(budget.userId, {
          title: percentage >= 100 ? 'Budget Exceeded!' : 'Budget Alert',
          message,
          type: NotificationType.BUDGET_ALERT,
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

  /**
   * Batch calculate spent amounts for multiple budgets (optimized to prevent N+1 queries)
   * @param budgets Array of budgets to calculate spent amounts for
   * @returns Map of budgetId -> spent amount
   */
  private async calculateBudgetsSpentBatch(budgets: Budget[]): Promise<Map<string, number>> {
    const spentMap = new Map<string, number>();

    if (budgets.length === 0) return spentMap;

    const userId = budgets[0].userId;

    // Calculate individually for each budget type to properly handle date ranges
    // This approach trades some efficiency for correctness, as each budget can have different date ranges
    const categoryBudgets = budgets.filter((b) => b.type === 'category' && b.categoryId);
    const tagBudgets = budgets.filter((b) => b.type === 'tag' && b.tagId);
    const overallBudgets = budgets.filter((b) => b.type !== 'category' && b.type !== 'tag');

    // Process category budgets in parallel with proper date filtering
    const categoryPromises = categoryBudgets.map(async (budget) => {
      const result = await this.transactionRepository
        .createQueryBuilder('t')
        .select('SUM(CAST(t.amount AS DECIMAL))', 'total')
        .where('t.userId = :userId', { userId })
        .andWhere('t.type = :type', { type: TransactionType.EXPENSE })
        .andWhere('t.categoryId = :categoryId', { categoryId: budget.categoryId })
        .andWhere('t.date >= :startDate', { startDate: budget.startDate })
        .andWhere('t.date <= :endDate', { endDate: budget.endDate })
        .andWhere('t.isDeleted = :isDeleted', { isDeleted: false })
        .getRawOne();

      return { budgetId: budget.id, spent: result?.total ? Number(result.total) : 0 };
    });

    // Process tag budgets in parallel with proper date filtering
    const tagPromises = tagBudgets.map(async (budget) => {
      const result = await this.transactionRepository
        .createQueryBuilder('t')
        .innerJoin('t.tags', 'tag')
        .select('SUM(CAST(t.amount AS DECIMAL))', 'total')
        .where('t.userId = :userId', { userId })
        .andWhere('t.type = :type', { type: TransactionType.EXPENSE })
        .andWhere('tag.id = :tagId', { tagId: budget.tagId })
        .andWhere('t.date >= :startDate', { startDate: budget.startDate })
        .andWhere('t.date <= :endDate', { endDate: budget.endDate })
        .andWhere('t.isDeleted = :isDeleted', { isDeleted: false })
        .getRawOne();

      return { budgetId: budget.id, spent: result?.total ? Number(result.total) : 0 };
    });

    // Process overall budgets in parallel
    const overallPromises = overallBudgets.map(async (budget) => {
      const spent = await this.calculateBudgetSpent(budget);
      return { budgetId: budget.id, spent };
    });

    // Wait for all queries to complete in parallel
    const allResults = await Promise.all([...categoryPromises, ...tagPromises, ...overallPromises]);

    // Populate the map with results
    allResults.forEach((result) => {
      spentMap.set(result.budgetId, result.spent);
    });

    return spentMap;
  }

  /**
   * Get spent amount for a single budget with date range filtering
   */
  private async getSpentForBudget(budget: Budget, precomputedTotal?: number): Promise<number> {
    // If we have a precomputed total (from batch query), filter by date range
    if (precomputedTotal !== undefined) {
      // Re-query with date filter (optimization: could batch this too)
      const baseWhere = {
        userId: budget.userId,
        type: TransactionType.EXPENSE,
        date: Between(budget.startDate, budget.endDate),
        isDeleted: false,
      };

      if (budget.type === 'category' && budget.categoryId) {
        const transactions = await this.transactionRepository.find({
          where: { ...baseWhere, categoryId: budget.categoryId },
        });
        return transactions.reduce((sum, t) => sum + Number(t.amount), 0);
      } else if (budget.type === 'tag' && budget.tagId) {
        const transactions = await this.transactionRepository
          .createQueryBuilder('transaction')
          .innerJoin('transaction.tags', 'tag', 'tag.id = :tagId', { tagId: budget.tagId })
          .where('transaction.userId = :userId', { userId: budget.userId })
          .andWhere('transaction.type = :type', { type: TransactionType.EXPENSE })
          .andWhere('transaction.date BETWEEN :startDate AND :endDate', {
            startDate: budget.startDate,
            endDate: budget.endDate,
          })
          .andWhere('transaction.isDeleted = :isDeleted', { isDeleted: false })
          .getMany();
        return transactions.reduce((sum, t) => sum + Number(t.amount), 0);
      }
    }

    return this.calculateBudgetSpent(budget);
  }

  private async calculateBudgetSpent(budget: Budget): Promise<number> {
    const baseWhere = {
      userId: budget.userId,
      type: TransactionType.EXPENSE,
      date: Between(budget.startDate, budget.endDate),
      isDeleted: false,
    };

    let transactions: Transaction[] = [];

    if (budget.type === 'category' && budget.categoryId) {
      // Category-based budget
      transactions = await this.transactionRepository.find({
        where: { ...baseWhere, categoryId: budget.categoryId },
      });
    } else if (budget.type === 'tag' && budget.tagId) {
      // Tag-based budget - need to join with tags
      transactions = await this.transactionRepository
        .createQueryBuilder('transaction')
        .innerJoin('transaction.tags', 'tag', 'tag.id = :tagId', { tagId: budget.tagId })
        .where('transaction.userId = :userId', { userId: budget.userId })
        .andWhere('transaction.type = :type', { type: TransactionType.EXPENSE })
        .andWhere('transaction.date BETWEEN :startDate AND :endDate', {
          startDate: budget.startDate,
          endDate: budget.endDate,
        })
        .andWhere('transaction.isDeleted = :isDeleted', { isDeleted: false })
        .getMany();
    } else {
      // Overall budget - all expenses
      transactions = await this.transactionRepository.find({ where: baseWhere });
    }

    return transactions.reduce((sum, t) => sum + Number(t.amount), 0);
  }
}

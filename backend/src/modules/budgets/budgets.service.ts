import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  ConflictException,
  Optional,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, LessThanOrEqual, MoreThanOrEqual, In } from 'typeorm';
import {
  Budget,
  Transaction,
  NotificationKind,
  TransactionType,
  Category,
  BudgetScope,
  Account,
  User,
} from '@database/entities';
import { CreateBudgetDto, UpdateBudgetDto } from './dto/budget.dto';
import { NotificationsGateway } from '@modules/notifications/notifications.gateway';
import { SubscriptionsService } from '@modules/subscriptions/subscriptions.service';
import { AuditService } from '../audit/audit.service';
import { AuditAction } from '@database/entities';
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
    @InjectRepository(Account)
    private accountRepository: Repository<Account>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @Optional() private notificationsGateway: NotificationsGateway,
    @Optional() private subscriptionsService: SubscriptionsService,
    private auditService: AuditService,
    private cacheService: CacheService,
  ) {}

  async create(userId: string, createDto: CreateBudgetDto) {
    if (createDto.idempotencyKey) {
      const existing = await this.budgetRepository.findOne({
        where: { userId, idempotencyKey: createDto.idempotencyKey },
      });
      if (existing) return this.findOne(existing.id, userId);
    }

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

    const { type, groupId, alertThreshold, ...rest } = createDto;

    for (const field of ['name', 'amount', 'period', 'startDate'] as const) {
      if (rest[field] == null) {
        throw new BadRequestException(`${field} is required`);
      }
    }

    const scopeIdField: Partial<Record<BudgetScope, string | undefined>> = {
      [BudgetScope.CATEGORY]: rest.categoryId,
      [BudgetScope.TAG]: rest.tagId,
      [BudgetScope.ACCOUNT]: rest.accountId,
      [BudgetScope.GROUP]: groupId,
    };

    let scope: BudgetScope;
    if (type !== undefined) {
      if (!Object.values(BudgetScope).includes(type)) {
        throw new BadRequestException(
          `type "${type}" is invalid — must be one of: ${Object.values(BudgetScope).join(', ')}`,
        );
      }
      scope = type;
    } else {
      // ponytail: no type given — infer scope from whichever *Id was actually sent instead of
      // forcing every caller to pass a redundant type field that must match it exactly.
      scope =
        (Object.keys(scopeIdField) as BudgetScope[]).find((s) => scopeIdField[s]) ??
        BudgetScope.OVERALL;
    }

    if (scope !== BudgetScope.OVERALL && !scopeIdField[scope]) {
      // scope is already validated against BudgetScope above, so `${scope}Id` can only ever be
      // categoryId/tagId/accountId/groupId — never "undefinedId" or a typo'd value.
      throw new BadRequestException(`type "${scope}" requires ${scope}Id`);
    }

    // Block a second active budget for the same scope + period (e.g. two "Overall" budgets
    // for the same month) — a double form submission or a repeat create call must not fork
    // the numbers users see for that period.
    const duplicateWhere: Record<string, unknown> = {
      userId,
      isActive: true,
      scope,
      startDate: rest.startDate,
    };
    if (scope === BudgetScope.CATEGORY) duplicateWhere.categoryId = rest.categoryId;
    if (scope === BudgetScope.TAG) duplicateWhere.tagId = rest.tagId;
    if (scope === BudgetScope.ACCOUNT) duplicateWhere.accountId = rest.accountId;
    if (scope === BudgetScope.GROUP) duplicateWhere.ledgerGroupId = groupId;

    const duplicate = await this.budgetRepository.findOne({ where: duplicateWhere });
    if (duplicate) {
      throw new ConflictException(
        `An active "${duplicate.name}" budget already covers this period — edit it instead of creating another.`,
      );
    }

    // Currency isn't always given explicitly — infer from the pinned account, then the user's
    // own profile currency, before falling back to the column's USD default. Without this an
    // "overall" budget for an INR user with no accountId silently stored dollars.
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
      newValues: { name: saved.name, amount: saved.amount, scope: saved.scope },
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
    const oldValues = { name: budget.name, amount: budget.amount, type: budget.scope };

    const { alertThreshold, ...rest } = updateDto;
    Object.assign(budget, rest);
    if (alertThreshold !== undefined) budget.alertThresholdPercent = alertThreshold;
    const saved = await this.budgetRepository.save(budget);

    // Audit log
    await this.auditService.createAuditLog({
      userId,
      action: AuditAction.UPDATE,
      entityType: 'Budget',
      entityId: saved.id,
      oldValues,
      newValues: { name: saved.name, amount: saved.amount, scope: saved.scope },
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
        isActive: true,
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
        isActive: true,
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
      .filter((b) => b.scope === 'category' && b.categoryId)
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

    if (
      roundedPercentage >= budget.alertThresholdPercent &&
      roundedPercentage > lastAlertedPercentage
    ) {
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
          type: NotificationKind.BUDGET_ALERT,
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
    const categoryBudgets = budgets.filter((b) => b.scope === 'category' && b.categoryId);
    const tagBudgets = budgets.filter((b) => b.scope === 'tag' && b.tagId);
    const overallBudgets = budgets.filter((b) => b.scope !== 'category' && b.scope !== 'tag');

    // Process category budgets in parallel with proper date filtering. A transaction with line
    // items attributes spend per line item's own category rather than the transaction's single
    // categoryId (a split receipt shouldn't be invisible to, or wrongly lump its whole total
    // into, one category's budget) — transactions with no line items still match by categoryId.
    const categoryPromises = categoryBudgets.map(async (budget) => {
      const result = await this.transactionRepository.query(
        `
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
        `,
        [userId, budget.categoryId, budget.startDate, budget.endDate],
      );

      const total = result?.[0]?.total;
      return { budgetId: budget.id, spent: total ? Number(total) : 0 };
    });

    // Process tag budgets in parallel with proper date filtering
    const tagPromises = tagBudgets.map(async (budget) => {
      const result = await this.transactionRepository
        .createQueryBuilder('t')
        .innerJoin('t.tagLinks', 'tagLink')
        .select('SUM(CAST(t.amount AS DECIMAL))', 'total')
        .where('t.userId = :userId', { userId })
        .andWhere('t.type = :type', { type: TransactionType.EXPENSE })
        .andWhere('tagLink.tagId = :tagId', { tagId: budget.tagId })
        .andWhere('t.date >= :startDate', { startDate: budget.startDate })
        .andWhere('t.date <= :endDate', { endDate: budget.endDate })
        .andWhere('t.deletedAt IS NULL')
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

  /** Amount of `transaction` attributable to `categoryId` — sums matching line items when
   * present (a split transaction's per-item portion), otherwise the whole amount if the
   * transaction's own categoryId matches. */
  private categoryAmountForTransaction(transaction: Transaction, categoryId: string): number {
    if (transaction.lineItems?.length) {
      return transaction.lineItems
        .filter((item) => item.categoryId === categoryId)
        .reduce((sum, item) => sum + Number(item.amount), 0);
    }
    return transaction.categoryId === categoryId ? Number(transaction.amount) : 0;
  }

  private async calculateBudgetSpent(budget: Budget): Promise<number> {
    const baseWhere = {
      userId: budget.userId,
      type: TransactionType.EXPENSE,
      date: Between(budget.startDate, budget.endDate),
    };

    let transactions: Transaction[] = [];

    if (budget.scope === 'category' && budget.categoryId) {
      // Category-based budget — fetch every expense in range (not filtered by categoryId, since
      // a matching line item's parent transaction may carry a different or no categoryId) and
      // attribute per-transaction via categoryAmountForTransaction below.
      transactions = await this.transactionRepository.find({
        where: baseWhere,
        relations: ['lineItems'],
      });
      return transactions.reduce(
        (sum, t) => sum + this.categoryAmountForTransaction(t, budget.categoryId as string),
        0,
      );
    } else if (budget.scope === 'tag' && budget.tagId) {
      // Tag-based budget - need to join with tags
      transactions = await this.transactionRepository
        .createQueryBuilder('transaction')
        .innerJoin('transaction.tagLinks', 'tagLink')
        .where('transaction.userId = :userId', { userId: budget.userId })
        .andWhere('tagLink.tagId = :tagId', { tagId: budget.tagId })
        .andWhere('transaction.type = :type', { type: TransactionType.EXPENSE })
        .andWhere('transaction.date BETWEEN :startDate AND :endDate', {
          startDate: budget.startDate,
          endDate: budget.endDate,
        })
        .andWhere('transaction.deletedAt IS NULL')
        .getMany();
    } else {
      // Overall budget - all expenses
      transactions = await this.transactionRepository.find({ where: baseWhere });
    }

    return transactions.reduce((sum, t) => sum + Number(t.amount), 0);
  }
}

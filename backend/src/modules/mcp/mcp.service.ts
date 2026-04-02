import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TransactionsService } from '@modules/transactions/transactions.service';
import { AccountsService } from '@modules/accounts/accounts.service';
import { CategoriesService } from '@modules/categories/categories.service';
import { BudgetsService } from '@modules/budgets/budgets.service';
import { GroupsService } from '@modules/groups/groups.service';
import { AnalyticsService } from '@modules/analytics/analytics.service';
import { AuditService } from '@modules/audit/audit.service';
import { ApiTokensService, TokenScope } from '@modules/api-tokens/api-tokens.service';
import { ApiToken } from '@database/entities/api-token.entity';

export interface McpUser {
  userId: string;
  email: string;
  role: string;
  subscriptionTier: string;
}

export interface McpSession {
  user: McpUser;
  tokenId?: string;
  permissions: string[];
}

export const TOOL_PERMISSIONS: Record<string, TokenScope[]> = {
  accounts_list: [TokenScope.READ],
  account_get: [TokenScope.READ],
  account_create: [TokenScope.WRITE],
  account_update_balance: [TokenScope.WRITE],
  transactions_list: [TokenScope.READ],
  transaction_create: [TokenScope.WRITE],
  transaction_get_stats: [TokenScope.READ],
  transactions_bulk_create: [TokenScope.WRITE],
  categories_list: [TokenScope.READ],
  category_create: [TokenScope.WRITE],
  budgets_list: [TokenScope.READ],
  budget_create: [TokenScope.WRITE],
  budget_get_spent: [TokenScope.READ],
  groups_list: [TokenScope.READ],
  group_create: [TokenScope.WRITE],
  group_add_member: [TokenScope.WRITE],
  group_create_expense: [TokenScope.WRITE],
  group_settle_up: [TokenScope.WRITE],
  analytics_summary: [TokenScope.READ],
  analytics_financial_overview: [TokenScope.READ],
  analytics_monthly_trends: [TokenScope.READ],
};

@Injectable()
export class McpService {
  private readonly logger = new Logger(McpService.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly transactionsService: TransactionsService,
    private readonly accountsService: AccountsService,
    private readonly categoriesService: CategoriesService,
    private readonly budgetsService: BudgetsService,
    private readonly groupsService: GroupsService,
    private readonly analyticsService: AnalyticsService,
    private readonly auditService: AuditService,
    private readonly apiTokensService: ApiTokensService,
  ) {}

  async validateApiKey(apiKey: string): Promise<ApiToken | null> {
    return this.apiTokensService.validateToken(apiKey);
  }

  hasPermission(token: ApiToken, requiredScopes: TokenScope[]): boolean {
    return this.apiTokensService.hasScope(token, requiredScopes);
  }

  getToolRequiredScopes(toolName: string): TokenScope[] {
    return TOOL_PERMISSIONS[toolName] || [TokenScope.READ];
  }

  async accountsList(userId: string, args: { type?: string; isActive?: boolean }) {
    return this.accountsService.findAll(userId, args);
  }

  async accountGet(userId: string, id: string) {
    return this.accountsService.findOne(id, userId);
  }

  async accountCreate(
    userId: string,
    data: { name: string; type: string; balance?: number; currency?: string; bankName?: string },
  ) {
    const account = await this.accountsService.create(userId, {
      ...data,
      isActive: true,
    });
    await this.auditAction(userId, 'ACCOUNT_CREATE', {
      accountId: account.id,
      name: data.name,
      type: data.type,
    });
    return account;
  }

  async accountUpdateBalance(
    userId: string,
    data: { id: string; amount: number; reason?: string },
  ) {
    const account = await this.accountsService.updateBalance(data.id, data.amount, data.reason);
    await this.auditAction(userId, 'ACCOUNT_BALANCE_UPDATE', {
      accountId: data.id,
      amount: data.amount,
      reason: data.reason,
    });
    return account;
  }

  async transactionsList(
    userId: string,
    args: {
      accountId?: string;
      categoryId?: string;
      type?: string;
      startDate?: string;
      endDate?: string;
      limit?: number;
      offset?: number;
    },
  ) {
    const filters = {
      accountId: args.accountId,
      categoryId: args.categoryId,
      type: args.type,
      startDate: args.startDate ? new Date(args.startDate) : undefined,
      endDate: args.endDate ? new Date(args.endDate) : undefined,
      limit: args.limit || 50,
      page: args.offset ? Math.floor(args.offset / (args.limit || 50)) + 1 : 1,
    };
    return this.transactionsService.findAll(userId, filters);
  }

  async transactionCreate(
    userId: string,
    data: {
      accountId: string;
      categoryId?: string;
      amount: number;
      description: string;
      date?: string;
      notes?: string;
      tags?: string[];
    },
  ) {
    const transaction = await this.transactionsService.create(userId, {
      ...data,
      date: data.date ? new Date(data.date) : new Date(),
      tagIds: data.tags,
    });
    await this.auditAction(userId, 'TRANSACTION_CREATE', {
      transactionId: transaction.id,
      amount: data.amount,
      description: data.description,
    });
    return transaction;
  }

  async transactionGetStats(
    userId: string,
    data: { startDate: string; endDate: string; accountId?: string; groupId?: string },
  ) {
    return this.transactionsService.getStats(userId, {
      startDate: new Date(data.startDate),
      endDate: new Date(data.endDate),
      accountId: data.accountId,
      groupId: data.groupId,
    });
  }

  async transactionsBulkCreate(
    userId: string,
    data: {
      transactions: Array<{
        accountId: string;
        categoryId?: string;
        amount: number;
        description: string;
        date: string;
        notes?: string;
      }>;
    },
  ) {
    const results = [];
    for (const tx of data.transactions) {
      const created = await this.transactionsService.create(userId, {
        ...tx,
        date: new Date(tx.date),
      });
      results.push(created);
    }
    await this.auditAction(userId, 'TRANSACTIONS_BULK_CREATE', { count: results.length });
    return { created: results.length, transactions: results };
  }

  async categoriesList(userId: string, args: { type?: string; tree?: boolean }) {
    const { type, tree = true } = args;
    if (tree) {
      return this.categoriesService.findTree(userId, type);
    }
    return this.categoriesService.findAll(userId, type ? { type } : {});
  }

  async categoryCreate(
    userId: string,
    data: { name: string; type: string; icon?: string; color?: string; parentId?: string },
  ) {
    const category = await this.categoriesService.create(userId, {
      ...data,
      isDefault: false,
    });
    await this.auditAction(userId, 'CATEGORY_CREATE', {
      categoryId: category.id,
      name: data.name,
      type: data.type,
    });
    return category;
  }

  async budgetsList(userId: string, args: { active?: boolean }) {
    if (args.active) {
      return this.budgetsService.findActive(userId);
    }
    return this.budgetsService.findAll(userId);
  }

  async budgetCreate(
    userId: string,
    data: {
      name: string;
      amount: number;
      period: string;
      categoryId?: string;
      startDate?: string;
      alertThreshold?: number;
    },
  ) {
    const budget = await this.budgetsService.create(userId, {
      ...data,
      startDate: data.startDate ? new Date(data.startDate) : new Date(),
      alertThreshold: data.alertThreshold || 80,
    });
    await this.auditAction(userId, 'BUDGET_CREATE', {
      budgetId: budget.id,
      name: data.name,
      amount: data.amount,
    });
    return budget;
  }

  async budgetGetSpent(userId: string, id: string) {
    return this.budgetsService.calculateBudgetSpent(id);
  }

  async groupsList(userId: string) {
    return this.groupsService.findAll(userId);
  }

  async groupCreate(
    userId: string,
    data: { name: string; description?: string; currency?: string },
  ) {
    const group = await this.groupsService.create(userId, data);
    await this.auditAction(userId, 'GROUP_CREATE', { groupId: group.id, name: data.name });
    return group;
  }

  async groupAddMember(userId: string, data: { groupId: string; email: string; role?: string }) {
    const member = await this.groupsService.addMember(data.groupId, data.email, data.role);
    await this.auditAction(userId, 'GROUP_ADD_MEMBER', {
      groupId: data.groupId,
      email: data.email,
      role: data.role,
    });
    return member;
  }

  async groupCreateExpense(
    userId: string,
    data: {
      groupId: string;
      description: string;
      amount: number;
      paidById: string;
      splitType?: string;
      splits?: Array<{ userId: string; amount: number }>;
    },
  ) {
    const expense = await this.groupsService.createTransaction(data.groupId, {
      description: data.description,
      amount: data.amount,
      paidById: data.paidById,
      splitType: data.splitType as any,
      splits: data.splits,
    });
    await this.auditAction(userId, 'GROUP_EXPENSE_CREATE', {
      groupId: data.groupId,
      amount: data.amount,
      description: data.description,
    });
    return expense;
  }

  async groupSettleUp(
    userId: string,
    data: { groupId: string; fromUserId: string; toUserId: string; amount: number },
  ) {
    const settlement = await this.groupsService.settleUp(
      data.groupId,
      data.fromUserId,
      data.toUserId,
      data.amount,
    );
    await this.auditAction(userId, 'GROUP_SETTLE', {
      groupId: data.groupId,
      fromUserId: data.fromUserId,
      toUserId: data.toUserId,
      amount: data.amount,
    });
    return settlement;
  }

  async analyticsSummary(userId: string, data: { startDate: string; endDate: string }) {
    return this.analyticsService.getAnalyticsSummary(userId, {
      startDate: new Date(data.startDate),
      endDate: new Date(data.endDate),
    });
  }

  async analyticsFinancialOverview(userId: string, data?: { asOfDate?: string }) {
    return this.analyticsService.getFinancialOverview(userId, {
      asOfDate: data?.asOfDate ? new Date(data.asOfDate) : new Date(),
    });
  }

  async analyticsMonthlyTrends(userId: string, data?: { months?: number }) {
    return this.analyticsService.getMonthlyTrends(userId, data?.months || 6);
  }

  private async auditAction(userId: string, action: string, details: Record<string, any>) {
    try {
      await this.auditService.log({
        userId,
        action: `MCP_${action}`,
        entityType: 'mcp_agent',
        metadata: details,
      });
    } catch (error) {
      this.logger.warn('Failed to audit MCP action', error);
    }
  }
}

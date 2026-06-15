import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TransactionsService } from '@modules/transactions/transactions.service';
import { AccountsService } from '@modules/accounts/accounts.service';
import { CategoriesService } from '@modules/categories/categories.service';
import { BudgetsService } from '@modules/budgets/budgets.service';
import { GroupsService } from '@modules/groups/groups.service';
import { AnalyticsService } from '@modules/analytics/analytics.service';
import { AuditService } from '@modules/audit/audit.service';
import { ApiTokensService } from '@modules/api-tokens/api-tokens.service';
import { ApiToken, ApiTokenScope } from '@database/entities';
import { AuditAction } from '@database/entities';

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

export const TOOL_PERMISSIONS: Record<string, ApiTokenScope[]> = {
  accounts_list: [ApiTokenScope.READ],
  account_get: [ApiTokenScope.READ],
  account_create: [ApiTokenScope.WRITE],
  account_update_balance: [ApiTokenScope.WRITE],
  transactions_list: [ApiTokenScope.READ],
  transaction_create: [ApiTokenScope.WRITE],
  transaction_get_stats: [ApiTokenScope.READ],
  transactions_bulk_create: [ApiTokenScope.WRITE],
  categories_list: [ApiTokenScope.READ],
  category_create: [ApiTokenScope.WRITE],
  budgets_list: [ApiTokenScope.READ],
  budget_create: [ApiTokenScope.WRITE],
  budget_get_spent: [ApiTokenScope.READ],
  groups_list: [ApiTokenScope.READ],
  group_create: [ApiTokenScope.WRITE],
  group_add_member: [ApiTokenScope.WRITE],
  group_create_expense: [ApiTokenScope.WRITE],
  group_settle_up: [ApiTokenScope.WRITE],
  analytics_summary: [ApiTokenScope.READ],
  analytics_financial_overview: [ApiTokenScope.READ],
  analytics_monthly_trends: [ApiTokenScope.READ],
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

  hasPermission(token: ApiToken, requiredScopes: ApiTokenScope[]): boolean {
    return this.apiTokensService.hasScope(token, requiredScopes);
  }

  getToolRequiredScopes(toolName: string): ApiTokenScope[] {
    return TOOL_PERMISSIONS[toolName] || [ApiTokenScope.READ];
  }

  async accountsList(userId: string, _args: Record<string, any>) {
    return this.accountsService.findAll(userId, {});
  }

  async accountGet(userId: string, id: string) {
    return this.accountsService.findOne(id, userId);
  }

  async accountCreate(userId: string, data: Record<string, any>) {
    const account = await this.accountsService.create(userId, data as any);
    await this.auditAction(userId, { accountId: account.id, name: data.name, type: data.type });
    return account;
  }

  async accountUpdateBalance(
    userId: string,
    data: { id: string; amount: number; reason?: string },
  ) {
    const account = await this.accountsService.updateBalance(data.id, data.amount, userId);
    await this.auditAction(userId, { accountId: data.id, amount: data.amount });
    return account;
  }

  async transactionsList(userId: string, args: Record<string, any>) {
    return this.transactionsService.findAll(userId, {
      accountId: args.accountId,
      categoryId: args.categoryId,
      type: args.type,
      startDate: args.startDate,
      endDate: args.endDate,
      limit: args.limit || 50,
      offset: args.offset,
    });
  }

  async transactionCreate(userId: string, data: Record<string, any>) {
    const transaction = await this.transactionsService.create(userId, data as any);
    await this.auditAction(userId, {
      transactionId: transaction.id,
      amount: data.amount,
      description: data.description,
    });
    return transaction;
  }

  async transactionGetStats(userId: string, data: { startDate: string; endDate: string }) {
    return this.transactionsService.getStats(
      userId,
      new Date(data.startDate),
      new Date(data.endDate),
    );
  }

  async transactionsBulkCreate(userId: string, data: { transactions: Record<string, any>[] }) {
    const results = [];
    for (const tx of data.transactions) {
      const created = await this.transactionsService.create(userId, tx as any);
      results.push(created);
    }
    await this.auditAction(userId, { count: results.length });
    return { created: results.length, transactions: results };
  }

  async categoriesList(userId: string, args: { type?: string; tree?: boolean }) {
    const { type, tree = true } = args;
    if (tree) {
      return this.categoriesService.findTree(userId);
    }
    return this.categoriesService.findAll(userId, type ? { type } : {});
  }

  async categoryCreate(userId: string, data: Record<string, any>) {
    const category = await this.categoriesService.create(userId, data as any);
    await this.auditAction(userId, { categoryId: category.id, name: data.name, type: data.type });
    return category;
  }

  async budgetsList(userId: string, args: { active?: boolean }) {
    if (args.active) {
      return this.budgetsService.findActive(userId);
    }
    return this.budgetsService.findAll(userId);
  }

  async budgetCreate(userId: string, data: Record<string, any>) {
    const budget = await this.budgetsService.create(userId, data as any);
    await this.auditAction(userId, { budgetId: budget.id, name: data.name, amount: data.amount });
    return budget;
  }

  async budgetGetSpent(userId: string, id: string) {
    return this.budgetsService.findOne(id, userId);
  }

  async groupsList(userId: string) {
    return this.groupsService.findAll(userId);
  }

  async groupCreate(userId: string, data: Record<string, any>) {
    const group = await this.groupsService.create(userId, data as any);
    await this.auditAction(userId, { groupId: group.id, name: data.name });
    return group;
  }

  async groupAddMember(userId: string, data: { groupId: string; email: string; role?: string }) {
    const member = await this.groupsService.addMember(data.groupId, userId, {
      userId: data.email,
      role: data.role as any,
    });
    await this.auditAction(userId, { groupId: data.groupId, email: data.email, role: data.role });
    return member;
  }

  async groupCreateExpense(userId: string, data: Record<string, any>) {
    const expense = await this.groupsService.addTransaction(data.groupId, userId, data as any);
    await this.auditAction(userId, {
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
    const settlement = await this.groupsService.settleUp(data.groupId, userId, {
      fromUserId: data.fromUserId,
      toUserId: data.toUserId,
      amount: data.amount,
    } as any);
    await this.auditAction(userId, {
      groupId: data.groupId,
      fromUserId: data.fromUserId,
      toUserId: data.toUserId,
      amount: data.amount,
    });
    return settlement;
  }

  async analyticsSummary(userId: string, data: { startDate?: string; endDate?: string }) {
    return this.analyticsService.getAnalyticsSummary(userId, {
      startDate: data.startDate,
      endDate: data.endDate,
    });
  }

  async analyticsFinancialOverview(userId: string, data?: Record<string, any>) {
    return this.analyticsService.getFinancialOverview(userId, {
      startDate: data?.startDate,
      endDate: data?.endDate,
    });
  }

  async analyticsMonthlyTrends(userId: string, data?: { months?: number }) {
    return this.analyticsService.getMonthlyTrends(userId, data?.months || 6);
  }

  private async auditAction(userId: string, details: Record<string, any>) {
    try {
      await this.auditService.log({
        userId,
        action: AuditAction.MCP_TOOL_CALLED,
        entityType: 'mcp_agent',
        metadata: details,
      } as any);
    } catch (error) {
      this.logger.warn('Failed to audit MCP action', error);
    }
  }
}

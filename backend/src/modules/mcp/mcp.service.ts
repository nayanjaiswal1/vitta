import { Injectable, Logger, OnModuleInit, ForbiddenException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { TransactionsService } from '@modules/transactions/transactions.service';
import { AccountsService } from '@modules/accounts/accounts.service';
import { CategoriesService } from '@modules/categories/categories.service';
import { BudgetsService } from '@modules/budgets/budgets.service';
import { GroupsService } from '@modules/groups/groups.service';
import { AnalyticsService } from '@modules/analytics/analytics.service';
import { AuthService } from '@modules/auth/auth.service';
import { AuditService } from '@modules/audit/audit.service';

export interface McpUser {
  userId: string;
  email: string;
  role: string;
  subscriptionTier: string;
}

export interface McpSession {
  user: McpUser;
  agentId?: string;
  permissions: string[];
}

@Injectable()
export class McpService implements OnModuleInit {
  private readonly logger = new Logger(McpService.name);
  private server: McpServer;
  private sessions: Map<string, McpSession> = new Map();

  private readonly AGENT_API_KEY_HEADER = 'x-agent-api-key';
  private readonly AGENT_PERMISSIONS = {
    READ: 'read',
    WRITE: 'write',
    DELETE: 'delete',
    ADMIN: 'admin',
  };

  constructor(
    private readonly configService: ConfigService,
    private readonly transactionsService: TransactionsService,
    private readonly accountsService: AccountsService,
    private readonly categoriesService: CategoriesService,
    private readonly budgetsService: BudgetsService,
    private readonly groupsService: GroupsService,
    private readonly analyticsService: AnalyticsService,
    private readonly authService: AuthService,
    private readonly auditService: AuditService,
  ) {}

  async onModuleInit() {
    await this.initializeServer();
  }

  private async initializeServer() {
    const serverName = this.configService.get<string>('mcp.serverName') || 'FMS AI Agent';
    const serverVersion = this.configService.get<string>('mcp.version') || '1.0.0';

    this.server = new McpServer({
      name: serverName,
      version: serverVersion,
    });

    this.registerTools();
    await this.startStdioTransport();
  }

  private async startStdioTransport() {
    try {
      const transport = new StdioServerTransport();
      await this.server.connect(transport);
      this.logger.log('MCP Server started with STDIO transport');
    } catch (error) {
      this.logger.error('Failed to start STDIO transport', error);
    }
  }

  validateApiKey(apiKey: string): McpSession | null {
    const validApiKeys = this.configService.get<string>('mcp.validApiKeys')?.split(',') || [];
    const keyConfig = validApiKeys.find((k) => k.trim() === apiKey);

    if (!keyConfig) {
      return null;
    }

    const [key, userId, permissionsStr] = keyConfig.split(':');

    return {
      user: {
        userId: userId || 'system',
        email: 'agent@system',
        role: 'agent',
        subscriptionTier: 'enterprise',
      },
      agentId: key,
      permissions: permissionsStr?.split('|') || [this.AGENT_PERMISSIONS.READ],
    };
  }

  hasPermission(session: McpSession, permission: string): boolean {
    return (
      session.permissions.includes(permission) ||
      session.permissions.includes(this.AGENT_PERMISSIONS.ADMIN)
    );
  }

  private async auditAction(
    userId: string,
    agentId: string | undefined,
    action: string,
    details: Record<string, any>,
  ) {
    try {
      await this.auditService.log({
        userId,
        action: `MCP_${action}`,
        entityType: 'mcp_agent',
        entityId: agentId,
        metadata: details,
      });
    } catch (error) {
      this.logger.warn('Failed to audit MCP action', error);
    }
  }

  private registerTools() {
    this.registerAccountTools();
    this.registerTransactionTools();
    this.registerCategoryTools();
    this.registerBudgetTools();
    this.registerGroupTools();
    this.registerAnalyticsTools();
  }

  private registerAccountTools() {
    this.server.registerTool(
      'accounts_list',
      {
        title: 'List Accounts',
        description:
          'Get all accounts for the authenticated user including bank accounts, wallets, cash, and cards',
        inputSchema: {
          type: z.object({
            type: z
              .enum(['BANK', 'WALLET', 'CASH', 'CARD', 'INVESTMENT'])
              .optional()
              .describe('Filter by account type'),
            isActive: z.boolean().optional().describe('Filter by active status'),
          }),
        },
      },
      async ({ type, isActive }) => {
        try {
          const accounts = await this.accountsService.findAll('system', { type, isActive });
          return {
            content: [{ type: 'text', text: JSON.stringify(accounts, null, 2) }],
          };
        } catch (error) {
          return { content: [{ type: 'text', text: `Error: ${error.message}` }], isError: true };
        }
      },
    );

    this.server.registerTool(
      'account_get',
      {
        title: 'Get Account Details',
        description:
          'Get detailed information about a specific account including balance and recent transactions',
        inputSchema: {
          id: z.string().describe('Account ID'),
        },
      },
      async ({ id }) => {
        try {
          const account = await this.accountsService.findOne(id, 'system');
          return {
            content: [{ type: 'text', text: JSON.stringify(account, null, 2) }],
          };
        } catch (error) {
          return { content: [{ type: 'text', text: `Error: ${error.message}` }], isError: true };
        }
      },
    );

    this.server.registerTool(
      'account_create',
      {
        title: 'Create Account',
        description: 'Create a new account such as a bank account, wallet, cash, or card',
        inputSchema: {
          name: z.string().describe('Account name'),
          type: z.enum(['BANK', 'WALLET', 'CASH', 'CARD', 'INVESTMENT']).describe('Account type'),
          balance: z.number().optional().describe('Initial balance'),
          currency: z.string().optional().describe('Currency code (default: USD)'),
          bankName: z.string().optional().describe('Bank name for bank accounts'),
        },
      },
      async ({ name, type, balance = 0, currency = 'USD', bankName }) => {
        try {
          const account = await this.accountsService.create('system', {
            name,
            type,
            balance,
            currency,
            bankName,
            isActive: true,
          });
          await this.auditAction('system', undefined, 'ACCOUNT_CREATE', {
            accountId: account.id,
            name,
            type,
          });
          return {
            content: [{ type: 'text', text: JSON.stringify(account, null, 2) }],
          };
        } catch (error) {
          return { content: [{ type: 'text', text: `Error: ${error.message}` }], isError: true };
        }
      },
    );

    this.server.registerTool(
      'account_update_balance',
      {
        title: 'Update Account Balance',
        description: 'Update the balance of an account (for corrections or manual adjustments)',
        inputSchema: {
          id: z.string().describe('Account ID'),
          amount: z.number().describe('New balance amount'),
          reason: z.string().optional().describe('Reason for balance update'),
        },
      },
      async ({ id, amount, reason }) => {
        try {
          const account = await this.accountsService.updateBalance(id, amount, reason);
          await this.auditAction('system', undefined, 'ACCOUNT_BALANCE_UPDATE', {
            accountId: id,
            amount,
            reason,
          });
          return {
            content: [{ type: 'text', text: JSON.stringify(account, null, 2) }],
          };
        } catch (error) {
          return { content: [{ type: 'text', text: `Error: ${error.message}` }], isError: true };
        }
      },
    );
  }

  private registerTransactionTools() {
    this.server.registerTool(
      'transactions_list',
      {
        title: 'List Transactions',
        description:
          'Get all transactions with optional filters for date range, account, category, and type',
        inputSchema: {
          accountId: z.string().optional().describe('Filter by account ID'),
          categoryId: z.string().optional().describe('Filter by category ID'),
          type: z
            .enum(['INCOME', 'EXPENSE', 'TRANSFER', 'LEND', 'BORROW', 'GROUP'])
            .optional()
            .describe('Transaction type'),
          startDate: z.string().optional().describe('Start date (ISO 8601)'),
          endDate: z.string().optional().describe('End date (ISO 8601)'),
          limit: z.number().optional().describe('Max results (default 50)'),
          offset: z.number().optional().describe('Offset for pagination'),
        },
      },
      async (args) => {
        try {
          const filters = {
            accountId: args.accountId,
            categoryId: args.categoryId,
            type: args.type,
            startDate: args.startDate ? new Date(args.startDate) : undefined,
            endDate: args.endDate ? new Date(args.endDate) : undefined,
            limit: args.limit || 50,
            page: args.offset ? Math.floor(args.offset / (args.limit || 50)) + 1 : 1,
          };
          const transactions = await this.transactionsService.findAll('system', filters);
          return {
            content: [{ type: 'text', text: JSON.stringify(transactions, null, 2) }],
          };
        } catch (error) {
          return { content: [{ type: 'text', text: `Error: ${error.message}` }], isError: true };
        }
      },
    );

    this.server.registerTool(
      'transaction_create',
      {
        title: 'Create Transaction',
        description: 'Create a new transaction (income, expense, or transfer)',
        inputSchema: {
          accountId: z.string().describe('Account ID'),
          categoryId: z.string().optional().describe('Category ID'),
          amount: z
            .number()
            .describe('Transaction amount (positive for income, negative for expense)'),
          description: z.string().describe('Transaction description'),
          date: z.string().optional().describe('Transaction date (ISO 8601, defaults to now)'),
          notes: z.string().optional().describe('Additional notes'),
          tags: z.array(z.string()).optional().describe('Tag IDs'),
        },
      },
      async ({ accountId, categoryId, amount, description, date, notes, tags }) => {
        try {
          const transaction = await this.transactionsService.create('system', {
            accountId,
            categoryId,
            amount,
            description,
            date: date ? new Date(date) : new Date(),
            notes,
            tagIds: tags,
          });
          await this.auditAction('system', undefined, 'TRANSACTION_CREATE', {
            transactionId: transaction.id,
            amount,
            description,
          });
          return {
            content: [{ type: 'text', text: JSON.stringify(transaction, null, 2) }],
          };
        } catch (error) {
          return { content: [{ type: 'text', text: `Error: ${error.message}` }], isError: true };
        }
      },
    );

    this.server.registerTool(
      'transaction_get_stats',
      {
        title: 'Get Transaction Statistics',
        description: 'Get income vs expense statistics for a time period',
        inputSchema: {
          startDate: z.string().describe('Start date (ISO 8601)'),
          endDate: z.string().describe('End date (ISO 8601)'),
          accountId: z.string().optional().describe('Filter by account ID'),
          groupId: z.string().optional().describe('Filter by group ID'),
        },
      },
      async ({ startDate, endDate, accountId, groupId }) => {
        try {
          const stats = await this.transactionsService.getStats('system', {
            startDate: new Date(startDate),
            endDate: new Date(endDate),
            accountId,
            groupId,
          });
          return {
            content: [{ type: 'text', text: JSON.stringify(stats, null, 2) }],
          };
        } catch (error) {
          return { content: [{ type: 'text', text: `Error: ${error.message}` }], isError: true };
        }
      },
    );

    this.server.registerTool(
      'transactions_bulk_create',
      {
        title: 'Bulk Create Transactions',
        description: 'Create multiple transactions at once (for imports)',
        inputSchema: {
          transactions: z
            .array(
              z.object({
                accountId: z.string(),
                categoryId: z.string().optional(),
                amount: z.number(),
                description: z.string(),
                date: z.string(),
                notes: z.string().optional(),
              }),
            )
            .describe('Array of transactions to create'),
        },
      },
      async ({ transactions }) => {
        try {
          const results = [];
          for (const tx of transactions) {
            const created = await this.transactionsService.create('system', {
              ...tx,
              date: new Date(tx.date),
            });
            results.push(created);
          }
          await this.auditAction('system', undefined, 'TRANSACTIONS_BULK_CREATE', {
            count: transactions.length,
          });
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({ created: results.length, transactions: results }, null, 2),
              },
            ],
          };
        } catch (error) {
          return { content: [{ type: 'text', text: `Error: ${error.message}` }], isError: true };
        }
      },
    );
  }

  private registerCategoryTools() {
    this.server.registerTool(
      'categories_list',
      {
        title: 'List Categories',
        description: 'Get all categories in a tree structure or flat list',
        inputSchema: {
          type: z.enum(['INCOME', 'EXPENSE']).optional().describe('Filter by type'),
          tree: z.boolean().optional().describe('Return as tree structure (default true)'),
        },
      },
      async ({ type, tree = true }) => {
        try {
          const categories = tree
            ? await this.categoriesService.findTree('system', type)
            : await this.categoriesService.findAll('system', type ? { type } : {});
          return {
            content: [{ type: 'text', text: JSON.stringify(categories, null, 2) }],
          };
        } catch (error) {
          return { content: [{ type: 'text', text: `Error: ${error.message}` }], isError: true };
        }
      },
    );

    this.server.registerTool(
      'category_create',
      {
        title: 'Create Category',
        description: 'Create a new transaction category',
        inputSchema: {
          name: z.string().describe('Category name'),
          type: z.enum(['INCOME', 'EXPENSE']).describe('Category type'),
          icon: z.string().optional().describe('Icon name'),
          color: z.string().optional().describe('Hex color code'),
          parentId: z.string().optional().describe('Parent category ID for subcategories'),
        },
      },
      async ({ name, type, icon, color, parentId }) => {
        try {
          const category = await this.categoriesService.create('system', {
            name,
            type,
            icon,
            color,
            parentId,
            isDefault: false,
          });
          await this.auditAction('system', undefined, 'CATEGORY_CREATE', {
            categoryId: category.id,
            name,
            type,
          });
          return {
            content: [{ type: 'text', text: JSON.stringify(category, null, 2) }],
          };
        } catch (error) {
          return { content: [{ type: 'text', text: `Error: ${error.message}` }], isError: true };
        }
      },
    );
  }

  private registerBudgetTools() {
    this.server.registerTool(
      'budgets_list',
      {
        title: 'List Budgets',
        description: 'Get all budgets including active and inactive',
        inputSchema: {
          active: z.boolean().optional().describe('Filter for active budgets only'),
        },
      },
      async ({ active }) => {
        try {
          const budgets = active
            ? await this.budgetsService.findActive('system')
            : await this.budgetsService.findAll('system');
          return {
            content: [{ type: 'text', text: JSON.stringify(budgets, null, 2) }],
          };
        } catch (error) {
          return { content: [{ type: 'text', text: `Error: ${error.message}` }], isError: true };
        }
      },
    );

    this.server.registerTool(
      'budget_create',
      {
        title: 'Create Budget',
        description: 'Create a new budget for a category or general spending',
        inputSchema: {
          name: z.string().describe('Budget name'),
          amount: z.number().describe('Budget amount'),
          period: z.enum(['WEEKLY', 'MONTHLY', 'YEARLY']).describe('Budget period'),
          categoryId: z
            .string()
            .optional()
            .describe('Category ID (optional, for category-specific budgets)'),
          startDate: z.string().optional().describe('Start date (ISO 8601)'),
          alertThreshold: z.number().optional().describe('Alert threshold percentage (0-100)'),
        },
      },
      async ({ name, amount, period, categoryId, startDate, alertThreshold }) => {
        try {
          const budget = await this.budgetsService.create('system', {
            name,
            amount,
            period,
            categoryId,
            startDate: startDate ? new Date(startDate) : new Date(),
            alertThreshold: alertThreshold || 80,
          });
          await this.auditAction('system', undefined, 'BUDGET_CREATE', {
            budgetId: budget.id,
            name,
            amount,
          });
          return {
            content: [{ type: 'text', text: JSON.stringify(budget, null, 2) }],
          };
        } catch (error) {
          return { content: [{ type: 'text', text: `Error: ${error.message}` }], isError: true };
        }
      },
    );

    this.server.registerTool(
      'budget_get_spent',
      {
        title: 'Get Budget Spent Amount',
        description: 'Calculate how much has been spent against a budget',
        inputSchema: {
          id: z.string().describe('Budget ID'),
        },
      },
      async ({ id }) => {
        try {
          const spent = await this.budgetsService.calculateBudgetSpent(id);
          return {
            content: [{ type: 'text', text: JSON.stringify(spent, null, 2) }],
          };
        } catch (error) {
          return { content: [{ type: 'text', text: `Error: ${error.message}` }], isError: true };
        }
      },
    );
  }

  private registerGroupTools() {
    this.server.registerTool(
      'groups_list',
      {
        title: 'List Groups',
        description: 'Get all groups the user is a member of',
        inputSchema: {},
      },
      async () => {
        try {
          const groups = await this.groupsService.findAll('system');
          return {
            content: [{ type: 'text', text: JSON.stringify(groups, null, 2) }],
          };
        } catch (error) {
          return { content: [{ type: 'text', text: `Error: ${error.message}` }], isError: true };
        }
      },
    );

    this.server.registerTool(
      'group_create',
      {
        title: 'Create Group',
        description: 'Create a new expense sharing group',
        inputSchema: {
          name: z.string().describe('Group name'),
          description: z.string().optional().describe('Group description'),
          currency: z.string().optional().describe('Default currency code (default: USD)'),
        },
      },
      async ({ name, description, currency = 'USD' }) => {
        try {
          const group = await this.groupsService.create('system', {
            name,
            description,
            currency,
          });
          await this.auditAction('system', undefined, 'GROUP_CREATE', { groupId: group.id, name });
          return {
            content: [{ type: 'text', text: JSON.stringify(group, null, 2) }],
          };
        } catch (error) {
          return { content: [{ type: 'text', text: `Error: ${error.message}` }], isError: true };
        }
      },
    );

    this.server.registerTool(
      'group_add_member',
      {
        title: 'Add Group Member',
        description: 'Add a user to an expense group',
        inputSchema: {
          groupId: z.string().describe('Group ID'),
          email: z.string().describe('User email to add'),
          role: z.enum(['ADMIN', 'MEMBER']).optional().describe('Member role (default MEMBER)'),
        },
      },
      async ({ groupId, email, role = 'MEMBER' }) => {
        try {
          const member = await this.groupsService.addMember(groupId, email, role);
          await this.auditAction('system', undefined, 'GROUP_ADD_MEMBER', { groupId, email, role });
          return {
            content: [{ type: 'text', text: JSON.stringify(member, null, 2) }],
          };
        } catch (error) {
          return { content: [{ type: 'text', text: `Error: ${error.message}` }], isError: true };
        }
      },
    );

    this.server.registerTool(
      'group_create_expense',
      {
        title: 'Create Group Expense',
        description: 'Create an expense in a group with automatic splitting',
        inputSchema: {
          groupId: z.string().describe('Group ID'),
          description: z.string().describe('Expense description'),
          amount: z.number().describe('Total expense amount'),
          paidById: z.string().describe('User ID who paid'),
          splitType: z
            .enum(['EQUAL', 'EXACT', 'PERCENTAGE'])
            .optional()
            .describe('How to split (default EQUAL)'),
          splits: z
            .array(
              z.object({
                userId: z.string(),
                amount: z.number(),
              }),
            )
            .optional()
            .describe('Custom splits (required for EXACT and PERCENTAGE)'),
        },
      },
      async ({ groupId, description, amount, paidById, splitType = 'EQUAL', splits }) => {
        try {
          const expense = await this.groupsService.createTransaction(groupId, {
            description,
            amount,
            paidById,
            splitType,
            splits,
          });
          await this.auditAction('system', undefined, 'GROUP_EXPENSE_CREATE', {
            groupId,
            amount,
            description,
          });
          return {
            content: [{ type: 'text', text: JSON.stringify(expense, null, 2) }],
          };
        } catch (error) {
          return { content: [{ type: 'text', text: `Error: ${error.message}` }], isError: true };
        }
      },
    );

    this.server.registerTool(
      'group_settle_up',
      {
        title: 'Settle Up Group Members',
        description: 'Settle debts between group members',
        inputSchema: {
          groupId: z.string().describe('Group ID'),
          fromUserId: z.string().describe('User ID paying'),
          toUserId: z.string().describe('User ID receiving'),
          amount: z.number().describe('Amount to settle'),
        },
      },
      async ({ groupId, fromUserId, toUserId, amount }) => {
        try {
          const settlement = await this.groupsService.settleUp(
            groupId,
            fromUserId,
            toUserId,
            amount,
          );
          await this.auditAction('system', undefined, 'GROUP_SETTLE', {
            groupId,
            fromUserId,
            toUserId,
            amount,
          });
          return {
            content: [{ type: 'text', text: JSON.stringify(settlement, null, 2) }],
          };
        } catch (error) {
          return { content: [{ type: 'text', text: `Error: ${error.message}` }], isError: true };
        }
      },
    );
  }

  private registerAnalyticsTools() {
    this.server.registerTool(
      'analytics_summary',
      {
        title: 'Get Analytics Summary',
        description:
          'Get comprehensive financial analytics including KPIs, trends, and category breakdown',
        inputSchema: {
          startDate: z.string().describe('Start date (ISO 8601)'),
          endDate: z.string().describe('End date (ISO 8601)'),
        },
      },
      async ({ startDate, endDate }) => {
        try {
          const summary = await this.analyticsService.getAnalyticsSummary('system', {
            startDate: new Date(startDate),
            endDate: new Date(endDate),
          });
          return {
            content: [{ type: 'text', text: JSON.stringify(summary, null, 2) }],
          };
        } catch (error) {
          return { content: [{ type: 'text', text: `Error: ${error.message}` }], isError: true };
        }
      },
    );

    this.server.registerTool(
      'analytics_financial_overview',
      {
        title: 'Get Financial Overview',
        description: 'Get a complete financial overview with all account balances and net worth',
        inputSchema: {
          asOfDate: z.string().optional().describe('Report date (ISO 8601, defaults to today)'),
        },
      },
      async ({ asOfDate }) => {
        try {
          const overview = await this.analyticsService.getFinancialOverview('system', {
            asOfDate: asOfDate ? new Date(asOfDate) : new Date(),
          });
          return {
            content: [{ type: 'text', text: JSON.stringify(overview, null, 2) }],
          };
        } catch (error) {
          return { content: [{ type: 'text', text: `Error: ${error.message}` }], isError: true };
        }
      },
    );

    this.server.registerTool(
      'analytics_monthly_trends',
      {
        title: 'Get Monthly Trends',
        description: 'Get monthly financial trends comparing current and previous periods',
        inputSchema: {
          months: z.number().optional().describe('Number of months to analyze (default 6)'),
        },
      },
      async ({ months = 6 }) => {
        try {
          const trends = await this.analyticsService.getMonthlyTrends('system', months);
          return {
            content: [{ type: 'text', text: JSON.stringify(trends, null, 2) }],
          };
        } catch (error) {
          return { content: [{ type: 'text', text: `Error: ${error.message}` }], isError: true };
        }
      },
    );
  }

  getServer(): McpServer {
    return this.server;
  }
}

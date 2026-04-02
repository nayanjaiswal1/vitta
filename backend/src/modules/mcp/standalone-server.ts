import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';

const FMS_API_URL = process.env.FMS_API_URL || 'http://localhost:3000/api';
const API_KEY = process.env.FMS_AGENT_API_KEY || '';

interface FmsApiResponse {
  data?: any;
  error?: string;
}

async function fmsApiCall<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const url = `${FMS_API_URL}${endpoint}`;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(API_KEY ? { 'x-agent-api-key': API_KEY } : {}),
    ...(options.headers as Record<string, string>),
  };

  const response = await fetch(url, {
    ...options,
    headers,
  });

  if (!response.ok) {
    throw new Error(`FMS API error: ${response.statusText}`);
  }

  const data = await response.json();
  if (data.error) {
    throw new Error(data.error);
  }

  return data.data || data;
}

function createFmsMcpServer(): McpServer {
  const server = new McpServer({
    name: 'FMS AI Agent',
    version: '1.0.0',
  });

  server.setRequestHandler({ method: 'tools/list' }, async () => ({
    tools: [
      {
        name: 'accounts_list',
        description:
          'List all accounts for the authenticated user including bank accounts, wallets, cash, and cards',
        inputSchema: {
          type: 'object',
          properties: {
            type: {
              type: 'string',
              enum: ['BANK', 'WALLET', 'CASH', 'CARD', 'INVESTMENT'],
              description: 'Filter by account type',
            },
            isActive: {
              type: 'boolean',
              description: 'Filter by active status',
            },
          },
        },
      },
      {
        name: 'account_get',
        description: 'Get detailed information about a specific account including balance',
        inputSchema: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              description: 'Account ID',
            },
          },
          required: ['id'],
        },
      },
      {
        name: 'account_create',
        description: 'Create a new account such as a bank account, wallet, cash, or card',
        inputSchema: {
          type: 'object',
          properties: {
            name: { type: 'string', description: 'Account name' },
            type: {
              type: 'string',
              enum: ['BANK', 'WALLET', 'CASH', 'CARD', 'INVESTMENT'],
              description: 'Account type',
            },
            balance: { type: 'number', description: 'Initial balance' },
            currency: { type: 'string', description: 'Currency code' },
            bankName: { type: 'string', description: 'Bank name' },
          },
          required: ['name', 'type'],
        },
      },
      {
        name: 'transactions_list',
        description:
          'Get all transactions with optional filters for date range, account, category, and type',
        inputSchema: {
          type: 'object',
          properties: {
            accountId: { type: 'string', description: 'Filter by account ID' },
            categoryId: { type: 'string', description: 'Filter by category ID' },
            type: {
              type: 'string',
              enum: ['INCOME', 'EXPENSE', 'TRANSFER', 'LEND', 'BORROW', 'GROUP'],
              description: 'Transaction type',
            },
            startDate: { type: 'string', description: 'Start date (ISO 8601)' },
            endDate: { type: 'string', description: 'End date (ISO 8601)' },
            limit: { type: 'number', description: 'Max results (default 50)' },
          },
        },
      },
      {
        name: 'transaction_create',
        description: 'Create a new transaction (income, expense, or transfer)',
        inputSchema: {
          type: 'object',
          properties: {
            accountId: { type: 'string', description: 'Account ID' },
            categoryId: { type: 'string', description: 'Category ID' },
            amount: { type: 'number', description: 'Transaction amount' },
            description: { type: 'string', description: 'Transaction description' },
            date: { type: 'string', description: 'Transaction date (ISO 8601)' },
            notes: { type: 'string', description: 'Additional notes' },
          },
          required: ['accountId', 'amount', 'description'],
        },
      },
      {
        name: 'transaction_get_stats',
        description: 'Get income vs expense statistics for a time period',
        inputSchema: {
          type: 'object',
          properties: {
            startDate: { type: 'string', description: 'Start date (ISO 8601)' },
            endDate: { type: 'string', description: 'End date (ISO 8601)' },
            accountId: { type: 'string', description: 'Filter by account ID' },
          },
          required: ['startDate', 'endDate'],
        },
      },
      {
        name: 'categories_list',
        description: 'Get all categories in a tree structure or flat list',
        inputSchema: {
          type: 'object',
          properties: {
            type: {
              type: 'string',
              enum: ['INCOME', 'EXPENSE'],
              description: 'Filter by type',
            },
            tree: {
              type: 'boolean',
              description: 'Return as tree structure (default true)',
            },
          },
        },
      },
      {
        name: 'category_create',
        description: 'Create a new transaction category',
        inputSchema: {
          type: 'object',
          properties: {
            name: { type: 'string', description: 'Category name' },
            type: {
              type: 'string',
              enum: ['INCOME', 'EXPENSE'],
              description: 'Category type',
            },
            icon: { type: 'string', description: 'Icon name' },
            color: { type: 'string', description: 'Hex color code' },
            parentId: { type: 'string', description: 'Parent category ID' },
          },
          required: ['name', 'type'],
        },
      },
      {
        name: 'budgets_list',
        description: 'Get all budgets including active and inactive',
        inputSchema: {
          type: 'object',
          properties: {
            active: {
              type: 'boolean',
              description: 'Filter for active budgets only',
            },
          },
        },
      },
      {
        name: 'budget_create',
        description: 'Create a new budget for a category or general spending',
        inputSchema: {
          type: 'object',
          properties: {
            name: { type: 'string', description: 'Budget name' },
            amount: { type: 'number', description: 'Budget amount' },
            period: {
              type: 'string',
              enum: ['WEEKLY', 'MONTHLY', 'YEARLY'],
              description: 'Budget period',
            },
            categoryId: { type: 'string', description: 'Category ID' },
            startDate: { type: 'string', description: 'Start date (ISO 8601)' },
            alertThreshold: { type: 'number', description: 'Alert threshold percentage' },
          },
          required: ['name', 'amount', 'period'],
        },
      },
      {
        name: 'budget_get_spent',
        description: 'Calculate how much has been spent against a budget',
        inputSchema: {
          type: 'object',
          properties: {
            id: { type: 'string', description: 'Budget ID' },
          },
          required: ['id'],
        },
      },
      {
        name: 'groups_list',
        description: 'Get all groups the user is a member of',
        inputSchema: {
          type: 'object',
          properties: {},
        },
      },
      {
        name: 'group_create',
        description: 'Create a new expense sharing group',
        inputSchema: {
          type: 'object',
          properties: {
            name: { type: 'string', description: 'Group name' },
            description: { type: 'string', description: 'Group description' },
            currency: { type: 'string', description: 'Default currency code' },
          },
          required: ['name'],
        },
      },
      {
        name: 'group_add_member',
        description: 'Add a user to an expense group',
        inputSchema: {
          type: 'object',
          properties: {
            groupId: { type: 'string', description: 'Group ID' },
            email: { type: 'string', description: 'User email to add' },
            role: {
              type: 'string',
              enum: ['ADMIN', 'MEMBER'],
              description: 'Member role',
            },
          },
          required: ['groupId', 'email'],
        },
      },
      {
        name: 'group_create_expense',
        description: 'Create an expense in a group with automatic splitting',
        inputSchema: {
          type: 'object',
          properties: {
            groupId: { type: 'string', description: 'Group ID' },
            description: { type: 'string', description: 'Expense description' },
            amount: { type: 'number', description: 'Total expense amount' },
            paidById: { type: 'string', description: 'User ID who paid' },
            splitType: {
              type: 'string',
              enum: ['EQUAL', 'EXACT', 'PERCENTAGE'],
              description: 'How to split',
            },
          },
          required: ['groupId', 'description', 'amount', 'paidById'],
        },
      },
      {
        name: 'group_settle_up',
        description: 'Settle debts between group members',
        inputSchema: {
          type: 'object',
          properties: {
            groupId: { type: 'string', description: 'Group ID' },
            fromUserId: { type: 'string', description: 'User ID paying' },
            toUserId: { type: 'string', description: 'User ID receiving' },
            amount: { type: 'number', description: 'Amount to settle' },
          },
          required: ['groupId', 'fromUserId', 'toUserId', 'amount'],
        },
      },
      {
        name: 'analytics_summary',
        description:
          'Get comprehensive financial analytics including KPIs, trends, and category breakdown',
        inputSchema: {
          type: 'object',
          properties: {
            startDate: { type: 'string', description: 'Start date (ISO 8601)' },
            endDate: { type: 'string', description: 'End date (ISO 8601)' },
          },
          required: ['startDate', 'endDate'],
        },
      },
      {
        name: 'analytics_financial_overview',
        description: 'Get a complete financial overview with all account balances and net worth',
        inputSchema: {
          type: 'object',
          properties: {
            asOfDate: { type: 'string', description: 'Report date (ISO 8601)' },
          },
        },
      },
      {
        name: 'analytics_monthly_trends',
        description: 'Get monthly financial trends comparing current and previous periods',
        inputSchema: {
          type: 'object',
          properties: {
            months: { type: 'number', description: 'Number of months to analyze (default 6)' },
          },
        },
      },
    ],
  }));

  server.setRequestHandler({ method: 'tools/call' }, async (request: any) => {
    const { name, arguments: args } = request.params;

    try {
      let result: any;

      switch (name) {
        case 'accounts_list':
          result = await fmsApiCall('/accounts', {
            method: 'GET',
            headers: API_KEY ? { 'x-agent-api-key': API_KEY } : {},
          });
          break;

        case 'account_get':
          result = await fmsApiCall(`/accounts/${args.id}`, { method: 'GET' });
          break;

        case 'account_create':
          result = await fmsApiCall('/accounts', {
            method: 'POST',
            body: JSON.stringify(args),
          });
          break;

        case 'transactions_list':
          result = await fmsApiCall('/transactions', {
            method: 'GET',
          });
          break;

        case 'transaction_create':
          result = await fmsApiCall('/transactions', {
            method: 'POST',
            body: JSON.stringify(args),
          });
          break;

        case 'transaction_get_stats':
          result = await fmsApiCall('/transactions/stats', {
            method: 'GET',
          });
          break;

        case 'categories_list':
          result = await fmsApiCall('/categories', { method: 'GET' });
          break;

        case 'category_create':
          result = await fmsApiCall('/categories', {
            method: 'POST',
            body: JSON.stringify(args),
          });
          break;

        case 'budgets_list':
          result = await fmsApiCall('/budgets', { method: 'GET' });
          break;

        case 'budget_create':
          result = await fmsApiCall('/budgets', {
            method: 'POST',
            body: JSON.stringify(args),
          });
          break;

        case 'budget_get_spent':
          result = await fmsApiCall(`/budgets/${args.id}/spent`, { method: 'GET' });
          break;

        case 'groups_list':
          result = await fmsApiCall('/groups', { method: 'GET' });
          break;

        case 'group_create':
          result = await fmsApiCall('/groups', {
            method: 'POST',
            body: JSON.stringify(args),
          });
          break;

        case 'group_add_member':
          result = await fmsApiCall(`/groups/${args.groupId}/members`, {
            method: 'POST',
            body: JSON.stringify({ email: args.email, role: args.role }),
          });
          break;

        case 'group_create_expense':
          result = await fmsApiCall(`/groups/${args.groupId}/transactions`, {
            method: 'POST',
            body: JSON.stringify(args),
          });
          break;

        case 'group_settle_up':
          result = await fmsApiCall(`/groups/${args.groupId}/settle`, {
            method: 'POST',
            body: JSON.stringify({
              fromUserId: args.fromUserId,
              toUserId: args.toUserId,
              amount: args.amount,
            }),
          });
          break;

        case 'analytics_summary':
          result = await fmsApiCall('/analytics/summary', { method: 'GET' });
          break;

        case 'analytics_financial_overview':
          result = await fmsApiCall('/analytics/overview', { method: 'GET' });
          break;

        case 'analytics_monthly_trends':
          result = await fmsApiCall('/analytics/trends', { method: 'GET' });
          break;

        default:
          return {
            content: [{ type: 'text', text: `Unknown tool: ${name}` }],
            isError: true,
          };
      }

      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    } catch (error: any) {
      return {
        content: [{ type: 'text', text: `Error: ${error.message}` }],
        isError: true,
      };
    }
  });

  return server;
}

async function main() {
  const server = createFmsMcpServer();
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('FMS MCP Server running on stdio');
}

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});

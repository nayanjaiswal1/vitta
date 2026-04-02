#!/usr/bin/env node

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';

const FMS_API_URL = process.env.FMS_API_URL || 'http://localhost:3000/api';
const API_KEY = process.env.FMS_AGENT_API_KEY || '';

async function fmsApiCall(endpoint, options = {}) {
  const url = `${FMS_API_URL}${endpoint}`;
  const headers = {
    'Content-Type': 'application/json',
    ...(API_KEY ? { 'x-agent-api-key': API_KEY } : {}),
    ...options.headers,
  };

  const response = await fetch(url, {
    ...options,
    headers,
  });

  if (!response.ok) {
    throw new Error(`FMS API error: ${response.statusText}`);
  }

  return response.json();
}

const server = new Server(
  {
    name: 'FMS AI Agent',
    version: '1.0.0',
  },
  {
    capabilities: {
      tools: {},
    },
  },
);

server.setRequestHandler({ method: 'tools/list' }, async () => ({
  tools: [
    {
      name: 'accounts_list',
      description: 'List all accounts including bank accounts, wallets, cash, and cards',
      inputSchema: {
        type: 'object',
        properties: {
          type: { type: 'string', enum: ['BANK', 'WALLET', 'CASH', 'CARD', 'INVESTMENT'] },
          isActive: { type: 'boolean' },
        },
      },
    },
    {
      name: 'account_get',
      description: 'Get detailed information about a specific account',
      inputSchema: {
        type: 'object',
        properties: { id: { type: 'string' } },
        required: ['id'],
      },
    },
    {
      name: 'transactions_list',
      description: 'Get all transactions with optional filters',
      inputSchema: {
        type: 'object',
        properties: {
          accountId: { type: 'string' },
          categoryId: { type: 'string' },
          type: { type: 'string', enum: ['INCOME', 'EXPENSE', 'TRANSFER'] },
          startDate: { type: 'string' },
          endDate: { type: 'string' },
          limit: { type: 'number' },
        },
      },
    },
    {
      name: 'transaction_create',
      description: 'Create a new transaction',
      inputSchema: {
        type: 'object',
        properties: {
          accountId: { type: 'string' },
          categoryId: { type: 'string' },
          amount: { type: 'number' },
          description: { type: 'string' },
          date: { type: 'string' },
        },
        required: ['accountId', 'amount', 'description'],
      },
    },
    {
      name: 'transaction_get_stats',
      description: 'Get income vs expense statistics',
      inputSchema: {
        type: 'object',
        properties: {
          startDate: { type: 'string' },
          endDate: { type: 'string' },
        },
        required: ['startDate', 'endDate'],
      },
    },
    {
      name: 'categories_list',
      description: 'Get all categories',
      inputSchema: {
        type: 'object',
        properties: {
          type: { type: 'string', enum: ['INCOME', 'EXPENSE'] },
          tree: { type: 'boolean' },
        },
      },
    },
    {
      name: 'budgets_list',
      description: 'Get all budgets',
      inputSchema: {
        type: 'object',
        properties: { active: { type: 'boolean' } },
      },
    },
    {
      name: 'groups_list',
      description: 'Get all groups',
      inputSchema: { type: 'object', properties: {} },
    },
    {
      name: 'analytics_summary',
      description: 'Get financial analytics summary',
      inputSchema: {
        type: 'object',
        properties: {
          startDate: { type: 'string' },
          endDate: { type: 'string' },
        },
        required: ['startDate', 'endDate'],
      },
    },
  ],
}));

server.setRequestHandler({ method: 'tools/call' }, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    let result;

    switch (name) {
      case 'accounts_list':
        result = await fmsApiCall('/accounts');
        break;
      case 'account_get':
        result = await fmsApiCall(`/accounts/${args.id}`);
        break;
      case 'transactions_list':
        result = await fmsApiCall('/transactions');
        break;
      case 'transaction_create':
        result = await fmsApiCall('/transactions', {
          method: 'POST',
          body: JSON.stringify(args),
        });
        break;
      case 'transaction_get_stats':
        result = await fmsApiCall('/transactions/stats');
        break;
      case 'categories_list':
        result = await fmsApiCall('/categories');
        break;
      case 'budgets_list':
        result = await fmsApiCall('/budgets');
        break;
      case 'groups_list':
        result = await fmsApiCall('/groups');
        break;
      case 'analytics_summary':
        result = await fmsApiCall('/analytics/summary');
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
  } catch (error) {
    return {
      content: [{ type: 'text', text: `Error: ${error.message}` }],
      isError: true,
    };
  }
});

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('FMS MCP Server running on stdio');
}

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});

# FMS AI Agent Protocol (MCP) Documentation

## Overview

The Finance Management System (FMS) implements the **Model Context Protocol (MCP)** to enable AI agents to interact directly with the FMS API. MCP is an open standard developed by Anthropic that provides a standardized way for AI applications to connect to external data sources and tools.

## Architecture

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   AI Agent      │────▶│   MCP Client    │────▶│   FMS MCP       │
│   (Claude,      │     │   (SDK)        │     │   Server        │
│    ChatGPT)     │     │                │     │                 │
└─────────────────┘     └─────────────────┘     └────────┬────────┘
                                                         │
                                                         ▼
                                                ┌─────────────────┐
                                                │   FMS Services  │
                                                │  (Accounts,     │
                                                │   Transactions, │
                                                │   Budgets...)   │
                                                └─────────────────┘
```

## Features

### Available Tools

#### Accounts (4 tools)

- `accounts_list` - List all accounts with optional filters
- `account_get` - Get detailed account information
- `account_create` - Create a new account
- `account_update_balance` - Update account balance

#### Transactions (4 tools)

- `transactions_list` - List transactions with filters (date, account, category)
- `transaction_create` - Create a new transaction
- `transaction_get_stats` - Get income vs expense statistics
- `transactions_bulk_create` - Bulk create transactions (for imports)

#### Categories (2 tools)

- `categories_list` - List categories (tree or flat structure)
- `category_create` - Create a new category

#### Budgets (3 tools)

- `budgets_list` - List all budgets
- `budget_create` - Create a new budget
- `budget_get_spent` - Calculate spent amount against a budget

#### Groups (5 tools)

- `groups_list` - List all groups
- `group_create` - Create a new expense group
- `group_add_member` - Add a member to group
- `group_create_expense` - Create group expense with splitting
- `group_settle_up` - Settle debts between members

#### Analytics (3 tools)

- `analytics_summary` - Get financial analytics summary
- `analytics_financial_overview` - Get complete financial overview
- `analytics_monthly_trends` - Get monthly trends analysis

## Authentication

### Option 1: Agent API Key (Recommended for AI Agents)

```
x-agent-api-key: your-agent-api-key
```

Configure API keys in environment:

```
MCP_VALID_API_KEYS=key1:userId1:read|write,key2:userId2:read
```

Format: `key:userId:permissions`

### Option 2: JWT Token (For User-Initiated Actions)

```
Authorization: Bearer jwt-token
```

## HTTP API Endpoints

### List Tools

```
GET /api/mcp/tools
```

### Call Tool

```
POST /api/mcp/call
Content-Type: application/json

{
  "tool": "accounts_list",
  "arguments": {
    "type": "BANK"
  }
}
```

### SSE Stream (Real-time Events)

```
GET /api/mcp/stream?clientId=your-client-id
```

### Health Check

```
GET /api/mcp/health
```

## Client SDK Usage

### Installation

```typescript
import { FmsMcpClient, FmsMcpAgent } from '@fms/shared';
```

### Basic Client Usage

```typescript
const client = new FmsMcpClient({
  baseUrl: 'http://localhost:3000/api',
  apiKey: 'your-agent-api-key',
});

const tools = await client.listTools();
const result = await client.callTool('accounts_list', { type: 'BANK' });
```

### Agent SDK Usage (Recommended)

```typescript
const agent = await FmsMcpAgent.create({
  baseUrl: 'http://localhost:3000/api',
  jwtToken: 'user-jwt-token',
});

await agent.initialize();

const accounts = await agent.accounts();
const bankAccounts = await accounts.list({ type: 'BANK' });

const transactions = await agent.transactions();
const stats = await transactions.getStats('2024-01-01', '2024-12-31');

const analytics = await agent.analytics();
const overview = await analytics.overview();
```

### Natural Language Query Handler

```typescript
async function handleQuery(agent: FmsMcpAgent, query: string) {
  const lowerQuery = query.toLowerCase();

  if (lowerQuery.includes('account') || lowerQuery.includes('balance')) {
    return await agent.accounts().list({ isActive: true });
  }

  if (lowerQuery.includes('budget') || lowerQuery.includes('spending')) {
    return await agent.budgets().list({ active: true });
  }

  if (lowerQuery.includes('transaction') || lowerQuery.includes('expense')) {
    return await agent.transactions().list({ limit: 10 });
  }

  if (lowerQuery.includes('analytics') || lowerQuery.includes('overview')) {
    const today = new Date().toISOString().split('T')[0];
    const monthStart = today.substring(0, 7) + '-01';
    return await agent.analytics().summary(monthStart, today);
  }

  throw new Error('Query not understood');
}
```

## Configuration

### Environment Variables

```env
# MCP Server Configuration
MCP_SERVER_NAME=FMS AI Agent
MCP_VERSION=1.0.0

# API Keys (comma-separated)
# Format: key:userId:permissions
MCP_VALID_API_KEYS=agent-key-1:user123:read|write,agent-key-2:user456:read
```

## Claude Desktop Integration

Add to `~/Library/Application Support/Claude/claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "fms": {
      "command": "node",
      "args": ["/path/to/backend/build/index.js"],
      "env": {
        "MCP_VALID_API_KEYS": "your-key:user123:read|write"
      }
    }
  }
}
```

## Security

### Permission Scopes

- `read` - View accounts, transactions, budgets, analytics
- `write` - Create and update transactions, accounts, budgets
- `delete` - Delete transactions and other data
- `admin` - Full access including user management

### Audit Logging

All MCP tool calls are logged to the audit system with:

- User/Agent ID
- Tool called
- Arguments passed
- Timestamp

### Rate Limiting

- MCP requests are subject to the same rate limiting as regular API requests
- Configured via ThrottlerModule in NestJS

## Error Handling

```typescript
try {
  const result = await agent.transactions().create({
    accountId: 'acc_xxx',
    amount: 100,
    description: 'Test transaction',
  });
} catch (error) {
  if (error.message.includes('unauthorized')) {
    // Handle authentication error
  } else if (error.message.includes('not found')) {
    // Handle not found error
  } else {
    // Handle other errors
  }
}
```

## Example: Complete AI Conversation

```
User: Show me my bank account balances

AI Tool Call: accounts_list({ type: "BANK" })
Result: {
  accounts: [
    { id: "acc_1", name: "Main Checking", balance: 5000, type: "BANK" },
    { id: "acc_2", name: "Savings", balance: 15000, type: "BANK" }
  ]
}

AI Response: "Your bank accounts are:
- Main Checking: $5,000.00
- Savings: $15,000.00
Total: $20,000.00"

---

User: I spent $50 on groceries yesterday

AI Tool Call: transaction_create({
  accountId: "acc_1",
  amount: -50,
  description: "Grocery shopping",
  date: "2024-01-15"
})
Result: { id: "txn_xxx", amount: -50, description: "Grocery shopping" }

AI Response: "I've recorded your $50 grocery expense to Main Checking account."

---

User: How much have I spent this month?

AI Tool Call: transaction_get_stats({
  startDate: "2024-01-01",
  endDate: "2024-01-16"
})
Result: { income: 3000, expenses: 1200, net: 1800 }

AI Response: "This month you've earned $3,000 and spent $1,200, leaving a net savings of $1,800."
```

## MCP Protocol Reference

For more information about the MCP protocol:

- [MCP Documentation](https://modelcontextprotocol.io)
- [MCP SDK (TypeScript)](https://github.com/modelcontextprotocol/typescript-sdk)
- [MCP SDK (Python)](https://github.com/modelcontextprotocol/python-sdk)

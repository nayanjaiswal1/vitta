# FMS AI Agent Protocol (MCP) Documentation

## Overview

FMS exposes its data (accounts, transactions, budgets, groups, analytics) to AI agents via two transports:

1. **`POST /mcp`** — the real, spec-compliant [Model Context Protocol](https://modelcontextprotocol.io): JSON-RPC 2.0 over Streamable HTTP, with OAuth 2.1 + PKCE + Dynamic Client Registration for auth. This is what **Claude Desktop and claude.ai's "remote MCP connector" feature** connect to — any standard MCP client works, no FMS-specific SDK required.
2. **`/mcp/v1/*`** — a legacy hand-rolled REST shape (`GET /mcp/v1/tools`, `POST /mcp/v1/call`, `GET /mcp/v1/health`), kept for agents already configured against it. Prefer the JSON-RPC transport for anything new.

Both transports share the same tool implementations and the same redaction/scope rules — see `backend/src/modules/mcp/mcp.service.ts` (`MCP_TOOLS` is the single source of truth for every tool's name, description, required scope, and input schema).

## Architecture

```
┌─────────────────┐     ┌──────────────────────┐     ┌─────────────────┐
│   AI Agent      │────▶│  POST /mcp           │────▶│   FMS Services  │
│  (Claude, any   │     │  (JSON-RPC, OAuth)   │     │  (Accounts,     │
│   MCP client)   │     │                       │     │   Transactions, │
└─────────────────┘     └──────────────────────┘     │   Budgets...)   │
                                                        └─────────────────┘
```

## Available Tools

`MCP_TOOLS` in `mcp.service.ts` is authoritative; this list is a summary.

#### Accounts

- `account_resolve` — one tool for every account lookup: no args → list all; `id` → get one; statement/email fields (`bankName`, `accountNumberLast4`, `ifscCode`, `accountHolderName`, `branchName`, `keywords`) → fuzzy-match against existing accounts and auto-create one if nothing matches closely enough (reuses `AccountMatchingService`, the same logic used for statement uploads).
- `account_update` — change an account's fields and/or set its balance (`balance` needs an admin-scoped token): set the balance. With `asOf` (YYYY-MM-DD) `amount` is the balance at the end of that day (e.g. a statement's closing balance) and later transactions are added on top; without it, overwrites the current balance.

#### Transactions

- `transactions_list` — list with filters (account, category, type, date range).
- Creating one transaction is `statement_import` with a single entry in `transactions` (use `lineItems` to record one invoice as one transaction with categorized line items). There is no separate single-create, single-update or single-delete tool.
- `transactions_bulk_apply` — update and/or delete any number of transactions in one call: `{ updates: [{ id, ...changed fields }], deleteIds: [...] }` (`deleteIds` needs an admin-scoped token).
- `transaction_get_stats` — income/expense stats for a date range.
- `statement_import` — one call for a whole parsed statement/invoice/mailbox: `{ account: {...match fields}, transactions: [...] }` resolves-or-creates the account and inserts every transaction against it. `account.closingBalance` (+ optional `closingDate`, default the last transaction's date) sets the account's balance on that day, later transactions on top.

#### Categories

- `categories_list`, `category_create`

#### Budgets

- `budgets_list`, `budget_create`, `budget_get_spent`

#### Groups

- `groups_list`, `group_create`, `group_create_expense`
- `group_add_member` _(admin scope)_ — grants a third party access to the group's data.
- `group_settle_up` _(admin scope)_ — moves money between users.

#### Analytics

- `analytics_summary`, `analytics_financial_overview`, `analytics_monthly_trends`
- `purchases_list`: products bought (receipt line items) and noted prices, grouped by product, with cheapest shop/location and when regular items are due
- `price_note_add`: remember a price without buying (no transaction); shows beside purchases of the same product

## Data Privacy

Every tool response — on both transports — passes through `redactMcpResult()` (`backend/src/common/utils/redact.ts`) before it leaves the server:

- `statementPassword`, `alternateAccountNumbers`, `iban`, `swiftCode`, `routingNumber`, and `matchingKeywords` are **always stripped**, regardless of scope.
- `ifscCode` and `accountNumberLast4` are masked to their last 4 characters (`••••1234`) unless the caller holds **admin** scope.
- Balances (`balance`, `lastReconciledBalance`) are masked unless the caller holds admin scope (`MCP_MASK_BALANCES=false` disables this).

Separately, the email-based transaction parser (`ai-provider.service.ts`) scrubs account numbers, IFSC/card numbers, phone numbers, and UPI IDs out of email content via `redactPii()` before sending it to any external AI provider (OpenAI/Ollama).

## Authentication

Both transports accept an `fms_`-prefixed API token, either as:

```
Authorization: Bearer fms_xxxxxxxx
```

or, on the legacy `/mcp/v1/*` routes only, as:

```
x-agent-api-key: fms_xxxxxxxx
```

Tokens are managed in **Settings → API Tokens** (scopes: `read`, `write`, `admin`) — create one manually there for a script or agent that doesn't support OAuth. There is no JWT-bearer fallback: a stolen user session token cannot be used as an MCP credential.

### OAuth 2.1 + PKCE (for Claude Desktop / claude.ai)

The JSON-RPC transport additionally supports the standard MCP OAuth flow, so a user can click "Connect" in Claude and approve access interactively instead of copy-pasting a token:

1. Client discovers `GET /.well-known/oauth-protected-resource` and `GET /.well-known/oauth-authorization-server`.
2. Client registers via `POST /oauth/register` (RFC 7591 Dynamic Client Registration) — public clients only, no client secret is ever issued.
3. Client sends the user to `GET /oauth/authorize` (with a PKCE `code_challenge`); FMS redirects to the frontend's `/mcp/consent` approval screen.
4. User approves; the frontend calls `POST /oauth/consent` (session-cookie authenticated) and is redirected back to the client with an authorization code.
5. Client exchanges the code at `POST /oauth/token` (`grant_type=authorization_code`, PKCE verifier required) for an access token (1h) + refresh token (30d, rotated on use).
6. `POST /oauth/revoke` revokes a token by value.

OAuth-issued tokens are ordinary rows in the same `api_tokens` table as manually-created ones (named `"<App Name> · mcp:<clientId>:access"`), so they show up in and can be revoked from **Settings → API Tokens** like any other token — there's no separate "connected apps" page.

## HTTP Endpoints

### JSON-RPC transport (recommended)

```
POST /mcp          # initialize, tools/list, tools/call (JSON-RPC 2.0 / Streamable HTTP)
GET  /mcp          # SSE stream for server-initiated messages (stateless: no session id)
```

### Legacy REST transport

```
GET  /mcp/v1/tools   # list tools grouped by category
POST /mcp/v1/call    # { "tool": "account_resolve", "arguments": { "type": "bank" } }
GET  /mcp/v1/health
```

## Client SDK Usage (legacy REST transport)

```typescript
import { FmsMcpClient, FmsMcpAgent, createFmsAgent } from '@fms/shared';

const agent = createFmsAgent({
  baseUrl: 'http://localhost:3000/api',
  apiKey: 'fms_xxxxxxxx',
});
await agent.initialize();

const accounts = await agent.accounts();
const bankAccounts = await (await accounts).resolve({});

const transactions = await agent.transactions();
const stats = await (await transactions).getStats('2024-01-01', '2024-12-31');
```

For the JSON-RPC transport, use any standard MCP client SDK (e.g. `@modelcontextprotocol/sdk`'s client) pointed at `POST /mcp` — no FMS-specific wrapper needed.

## Example: Complete AI Conversation

```
User: I spent $50 on groceries yesterday

AI Tool Call: statement_import({
  transactions: [{
    accountId: "acc_1",
    amount: -50,
    description: "Grocery shopping",
    date: "2024-01-15"
  }]
})
Result: { id: "txn_xxx", amount: -50, description: "Grocery shopping" }

AI Response: "I've recorded your $50 grocery expense to Main Checking account."

---

User: [uploads a bank statement PDF directly in chat]

AI Tool Call: statement_import({
  account: { bankName: "HDFC Bank", accountNumberLast4: "4321", ifscCode: "HDFC0001234" },
  transactions: [ /* every row the AI extracted from the PDF */ ]
})
Result: { account: {...}, accountCreated: false, created: 42, transactions: [...] }

AI Response: "Matched this to your HDFC Bank ••••4321 account and imported 42 transactions."
```

## MCP Protocol Reference

- [MCP Documentation](https://modelcontextprotocol.io)
- [MCP SDK (TypeScript)](https://github.com/modelcontextprotocol/typescript-sdk)
- [MCP SDK (Python)](https://github.com/modelcontextprotocol/python-sdk)

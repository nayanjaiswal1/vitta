import { HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TransactionsService } from '@modules/transactions/transactions.service';
import { MONEY_RULES_TEXT } from '@modules/transactions/money-rules';
import { setBalanceAsOf } from '@modules/transactions/balance-effects';
import { parseDate } from '@modules/statement-sync/statement-format';
import { TransactionImportService } from '@modules/transactions/transaction-import.service';
import { AccountsService } from '@modules/accounts/accounts.service';
import { AccountMatchingService } from '@modules/accounts/account-matching.service';
import { CategoriesService } from '@modules/categories/categories.service';
import { TagsService } from '@modules/tags/tags.service';
import { BudgetsService } from '@modules/budgets/budgets.service';
import { GroupsService } from '@modules/groups/groups.service';
import { AnalyticsService } from '@modules/analytics/analytics.service';
import { AuditService } from '@modules/audit/audit.service';
import { ApiTokensService } from '@modules/api-tokens/api-tokens.service';
import { StorageService } from '@common/storage/storage.service';
import { AI_ICON_KEYS } from '@modules/ai/dto/ai.dto';
import { AiService } from '@modules/ai/ai.service';
import { JobMonitorService } from '@modules/job-monitor/job-monitor.service';
import { RecalibrationAction } from '@modules/categories/dto/recalibration.dto';
import { CategoryRecalibrationJobData } from '@modules/categories/category-recalibration.processor';
import { InjectRepository } from '@nestjs/typeorm';
import { InjectQueue } from '@nestjs/bull';
import { Repository } from 'typeorm';
import { Queue } from 'bull';
import { AccountType, ApiToken, ApiTokenScope, JobKind, User } from '@database/entities';
import { AuditAction } from '@database/entities';
import { redactMcpResult } from '@common/utils/redact';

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

export interface McpToolDef {
  name: string;
  category: string;
  description: string;
  scopes: ApiTokenScope[];
  inputSchema: Record<string, any>;
}

const money = {
  type: 'number',
  description:
    "Positive; direction comes from `type`, not the sign. One exception: a refund or cashback on a purchase is type 'expense' with a NEGATIVE amount (in the purchase's category), so it reduces spending instead of counting as income.",
};

const transferToAccountId = {
  type: 'string',
  description:
    "Required when type is 'transfer': the account the money goes to (accountId is where it leaves); id or slug. Moving money between the user's own accounts — e.g. paying a credit card bill from a bank account — is ONE transfer, never an expense plus an income.",
};

// Each transaction.create() runs its own DB transaction plus synchronous post-create
// side effects (categorization, pattern detection, audit log) — observed at ~5-10s each
// in dev. A caller dumping "everything in one mailbox" must page past this rather than
// risk a request that runs for minutes and blows through any reasonable proxy timeout.
const MAX_BULK_TRANSACTIONS = 200;
const MAX_BULK_BUDGETS = 50;
const MAX_PAGE_SIZE = 1000;
const isoDate = { type: 'string', description: 'ISO 8601 date' };
const balance = {
  type: 'number',
  description: 'An account balance; negative when money is owed (credit card, loan).',
};

/** Human-readable, stable-enough key derived from a name — e.g. "Weekly Groceries" -> "weekly-groceries". */
function slugify(value: string): string {
  return (
    value
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'item'
  );
}

function toonEscape(value: unknown): string {
  if (value === null || value === undefined) return '';
  const s = String(value);
  return /[,"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/**
 * Renders a uniform array of flat objects as a compact TOON-style block (one header line
 * declaring row count + field names, then one comma-separated line per row) instead of a
 * JSON array that repeats every field name once per row. Used for MCP tool output an agent
 * only needs to skim/resolve from — categories, accounts — not full JSON records.
 */
function toToon(name: string, rows: Record<string, any>[]): string {
  if (!rows || rows.length === 0) return `${name}[0]:`;
  const fields = Object.keys(rows[0]);
  const header = `${name}[${rows.length}]{${fields.join(',')}}:`;
  const body = rows.map((r) => '  ' + fields.map((f) => toonEscape(r[f])).join(','));
  return [header, ...body].join('\n');
}

/**
 * Single source of truth for every MCP tool: name, description, required scope, and
 * JSON Schema for its arguments. Both the legacy REST `/mcp/v1/tools` listing and the
 * JSON-RPC `tools/list` method read this same array, and `TOOL_PERMISSIONS` below is
 * derived from it — there is exactly one place that knows what a tool is.
 */
export const MCP_TOOLS: McpToolDef[] = [
  {
    name: 'context_list',
    category: 'context',
    description:
      "One call for everything needed to fill in a transaction: your categories, your accounts, and your groups with full member lists (most recently used group first). Categories and accounts come back as compact TOON blocks (one header line + one line per row, e.g. `categories[3]{slug,type}:` then one `slug,type` row each) keyed by `slug`, not the internal id — pass that slug straight into transaction_create's categoryId/accountId, no id lookup needed. Call this before transaction_create instead of categories_list/account_resolve/groups_list.",
    scopes: [ApiTokenScope.READ],
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'account_resolve',
    category: 'accounts',
    description:
      "For a single full account record (pass `id`), or to match/auto-create an account from parsed statement/email fields (bankName, accountNumberLast4, ifscCode, accountHolderName, branchName, keywords). Passing nothing lists all accounts as a compact TOON block (slug + last4), same shape as context_list's `accounts` — prefer context_list instead when you also need categories/groups in the same call.",
    scopes: [ApiTokenScope.WRITE],
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'Account id to fetch a single account' },
        accountNumberLast4: { type: 'string' },
        bankName: { type: 'string' },
        accountHolderName: { type: 'string' },
        ifscCode: { type: 'string' },
        branchName: { type: 'string' },
        keywords: { type: 'array', items: { type: 'string' } },
        balance: money,
        currency: { type: 'string' },
      },
    },
  },
  {
    name: 'account_update_balance',
    category: 'accounts',
    description:
      'Set an account’s balance. With `asOf` (e.g. a statement’s closing date) `amount` is the balance at the end of that day and every transaction dated after it is added on top — use this for a balance printed on a statement. Without `asOf` it overwrites the current balance.',
    scopes: [ApiTokenScope.ADMIN],
    inputSchema: {
      type: 'object',
      required: ['id', 'amount'],
      properties: {
        id: { type: 'string', description: 'Account id or slug (from context_list)' },
        amount: balance,
        asOf: { type: 'string', description: 'YYYY-MM-DD: the day `amount` is the balance for' },
        reason: { type: 'string' },
      },
    },
  },
  {
    name: 'account_update',
    category: 'accounts',
    description:
      "Update an account's own fields (name, type, currency, institution, ...). For the cached balance, use account_update_balance instead.",
    scopes: [ApiTokenScope.WRITE],
    inputSchema: {
      type: 'object',
      required: ['id'],
      properties: {
        id: { type: 'string', description: 'Account id or slug (from context_list)' },
        name: { type: 'string' },
        type: { type: 'string' },
        currency: { type: 'string' },
        institution: { type: 'string' },
        accountNumber: { type: 'string', description: 'Last 4 digits' },
        description: { type: 'string' },
      },
    },
  },
  {
    name: 'account_delete',
    category: 'accounts',
    description:
      "Archive an account (soft delete): it drops out of context_list/pickers and can no longer receive new transactions, but every transaction it already has stays fully intact for historical reports. Use account_restore to undo. This is what you want for essentially every 'delete this account' request — there is no hard-delete tool here on purpose, since permanently removing an account with transaction history would corrupt past reports.",
    scopes: [ApiTokenScope.ADMIN],
    inputSchema: {
      type: 'object',
      required: ['id'],
      properties: { id: { type: 'string', description: 'Account id or slug (from context_list)' } },
    },
  },
  {
    name: 'account_restore',
    category: 'accounts',
    description:
      "Undo account_delete — the account becomes usable for new transactions again and reappears in context_list/pickers. Accepts the same id or slug (an archived account's slug isn't in context_list, since that only lists active ones — use the id from when it was archived, or ask the user).",
    scopes: [ApiTokenScope.ADMIN],
    inputSchema: {
      type: 'object',
      required: ['id'],
      properties: {
        id: { type: 'string', description: 'Account id or slug of the archived account' },
      },
    },
  },
  {
    name: 'transactions_list',
    category: 'transactions',
    description: 'List transactions with optional filters.',
    scopes: [ApiTokenScope.READ],
    inputSchema: {
      type: 'object',
      properties: {
        accountId: { type: 'string', description: 'Account id or slug (from context_list)' },
        categoryId: {
          type: 'string',
          description:
            'Category id or slug (from context_list). Must already exist — unlike transaction_create, an unmatched filter value is an error, not a new category.',
        },
        type: { type: 'string', enum: ['income', 'expense'] },
        startDate: isoDate,
        endDate: isoDate,
        limit: { type: 'number' },
        offset: { type: 'number' },
      },
    },
  },
  {
    name: 'transaction_create',
    category: 'transactions',
    description:
      "Create a transaction. Pass fields directly for a single transaction — use `lineItems` (each with amount, description, optional categoryId) to record one invoice as ONE transaction with categorized line items, not several transactions (never list items in notes). If `amount` (the charged total) is also given and the items don't add up to it, a \"Tax & other charges\" line is added or a discount is spread across the items. Or pass { transactions: [...] } to create many independent transactions in one call. Every `categoryId` (top-level and per line item) also accepts a plain category name — it is resolved against the user's categories or created if it doesn't exist yet, so you don't need categories_list/category_create first. Before inserting, each transaction is matched against existing ones on the same account (same date, amount, and a similar description) — a match is treated as the same real-world purchase: any fields it's missing (category, notes, lineItems, merchantName, aiDisplayName/aiIconKey) get filled in and any `attachment` gets attached, instead of creating a second row. The response for a matched one carries `duplicate: true` and `matchedTransactionId` — check for that rather than assuming a fresh id means a new row was made. Safe to retry with the same details after a failed call.",
    scopes: [ApiTokenScope.WRITE],
    inputSchema: {
      type: 'object',
      properties: {
        accountId: {
          type: 'string',
          description:
            'Required for a single transaction. Accepts an account id, or the `slug` shown by context_list — resolved automatically, no separate account_resolve lookup needed. Omit only when using `transactions` for a bulk create, where each item must carry its own accountId (also slug-or-id).',
        },
        categoryId: {
          type: 'string',
          description:
            'Category id, or the `slug` shown by context_list, or a plain new name to create — resolved/created automatically.',
        },
        amount: money,
        description: { type: 'string' },
        date: isoDate,
        type: { type: 'string', enum: ['income', 'expense', 'transfer'] },
        transferToAccountId,
        refundOfTransactionId: {
          type: 'string',
          description:
            'For a refund/cashback (type "expense", negative amount): id of the purchase it came back from, so that purchase shows its net price.',
        },
        notes: { type: 'string' },
        tags: {
          type: 'array',
          items: { type: 'string' },
          description:
            "Tag names (or ids) — each is resolved against the user's tags or created if it doesn't exist yet, so you don't need a separate tag lookup first.",
        },
        merchantName: {
          type: 'string',
          description:
            'Who was paid (or who paid), e.g. "Swiggy", "Sharma Medical". Optional — when omitted, a well-known brand in the description is used. Set it for local shops the app does not recognise; leave it out for transfers and payments to friends.',
        },
        aiDisplayName: {
          type: 'string',
          description:
            'A clean, human-friendly name for this transaction (max 120 chars), distinct from the raw description — e.g. "Weekly groceries" instead of "DMART AUNDH PUNE#4471". Set this yourself when you have enough context; the app will not auto-generate one for transactions created via this tool.',
        },
        aiIconKey: {
          type: 'string',
          enum: AI_ICON_KEYS as unknown as string[],
          description: 'Best-matching icon key for aiDisplayName, from the enum list.',
        },
        idempotencyKey: {
          type: 'string',
          description:
            'Optional stable key (e.g. hash of date+amount+description+accountId) — a repeat call with the same key is a no-op instead of a duplicate. Use this when re-sending a batch that might partially overlap a previous import.',
        },
        attachment: {
          type: 'string',
          description:
            'Invoice/receipt image for this transaction, as a base64 data URI (e.g. "data:image/jpeg;base64,..." or "data:application/pdf;base64,..."). Stored and attached to the created transaction.',
        },
        lineItems: {
          type: 'array',
          description:
            'Split this one transaction into categorized line items (e.g. invoice items)',
          items: {
            type: 'object',
            required: ['amount', 'description'],
            properties: {
              amount: money,
              description: { type: 'string' },
              categoryId: {
                type: 'string',
                description: 'Category id, slug, or a plain new name to resolve/create',
              },
            },
          },
        },
        transactions: {
          type: 'array',
          description:
            'Provide this instead of the fields above to create many transactions at once',
          items: { type: 'object' },
        },
        split: {
          type: 'object',
          description:
            'Optional — attach this transaction to a group/person split at creation time instead of a separate call. Use context_list first to get groupId/slug and member ids. Provide exactly one of groupId or newGroup.',
          properties: {
            groupId: {
              type: 'string',
              description: 'Existing group id or slug, from context_list/groups_list',
            },
            newGroup: {
              type: 'object',
              description: 'Create a new group/person for this split instead of using groupId',
              required: ['name', 'participants'],
              properties: {
                name: { type: 'string' },
                participants: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      userId: { type: 'string' },
                      displayName: { type: 'string' },
                      email: { type: 'string' },
                      phone: { type: 'string' },
                    },
                  },
                },
              },
            },
            paidByMemberId: {
              type: 'string',
              description:
                'Who paid: a memberId, userId, or "new:<index>" into newGroup.participants. Defaults to the caller.',
            },
            splitType: {
              type: 'string',
              enum: ['equal', 'exact', 'percentage', 'shares', 'itemized'],
            },
            splits: {
              type: 'object',
              description:
                'Required for non-itemized splitType: participant reference -> amount owed',
            },
          },
        },
      },
    },
  },
  {
    name: 'transaction_update',
    category: 'transactions',
    description:
      'Patch an existing transaction — only the fields you pass are changed, everything else is left alone. accountId/categoryId accept a slug or id (same as transaction_create); pass categoryId: null to clear the category, or tags: [] to clear all tags. version (if you have it from a prior read) is checked for optimistic concurrency — omit it to skip that check.',
    scopes: [ApiTokenScope.WRITE],
    inputSchema: {
      type: 'object',
      required: ['id'],
      properties: {
        id: { type: 'string', description: 'Transaction id to update' },
        version: { type: 'number', description: 'Optional optimistic-concurrency check' },
        accountId: { type: 'string', description: 'Account id or slug (from context_list)' },
        categoryId: {
          type: 'string',
          description: 'Category id, slug, or a plain new name to resolve/create; null clears it',
        },
        amount: money,
        description: { type: 'string' },
        date: isoDate,
        type: { type: 'string', enum: ['income', 'expense', 'transfer'] },
        transferToAccountId,
        refundOfTransactionId: {
          type: 'string',
          description:
            'For a refund/cashback (type "expense", negative amount): id of the purchase it came back from, so that purchase shows its net price.',
        },
        notes: { type: 'string' },
        location: { type: 'string' },
        currency: { type: 'string' },
        tags: {
          type: 'array',
          items: { type: 'string' },
          description:
            'Replaces the full tag set with these (names or ids, resolved/created as needed). Pass [] to clear all tags. Omit to leave tags untouched.',
        },
        merchantName: { type: 'string', description: 'Who was paid; "" clears it.' },
        aiDisplayName: { type: 'string' },
        aiIconKey: { type: 'string', enum: AI_ICON_KEYS as unknown as string[] },
        lineItems: {
          type: 'array',
          description:
            'Replaces all line items (invoice items). The amount becomes their sum, or pass `amount` too and the items are fitted to it (tax/charges line or spread discount). Pass [] to clear. Use this, never notes, to itemize a transaction.',
          items: {
            type: 'object',
            required: ['amount', 'description'],
            properties: {
              amount: money,
              description: { type: 'string' },
              categoryId: {
                type: 'string',
                description: 'Category id, slug, or a plain new name to resolve/create',
              },
            },
          },
        },
      },
    },
  },
  {
    name: 'transactions_bulk_apply',
    category: 'transactions',
    description:
      'Update and/or delete many transactions in ONE call — use this instead of looping transaction_update/transaction_delete. Each entry in `updates` is { id, ...only the fields that change } with the same fields and slug/name resolution as transaction_update. `deleteIds` needs an admin-scoped token. Per-item failures are returned in `errors`; the other items still apply. For a transfer, from = accountId and to = transferToAccountId.\n' +
      MONEY_RULES_TEXT,
    scopes: [ApiTokenScope.WRITE],
    inputSchema: {
      type: 'object',
      properties: {
        updates: {
          type: 'array',
          description: 'Patches — id plus only the changed fields (see transaction_update)',
          items: { type: 'object', required: ['id'] },
        },
        deleteIds: {
          type: 'array',
          items: { type: 'string' },
          description: 'Transaction ids to delete (soft delete, balances reversed)',
        },
      },
    },
  },
  {
    name: 'transaction_delete',
    category: 'transactions',
    description:
      'Delete a transaction and reverse its effect on the account balance (soft delete). Irreversible via this API.',
    scopes: [ApiTokenScope.ADMIN],
    inputSchema: {
      type: 'object',
      required: ['id'],
      properties: { id: { type: 'string', description: 'Transaction id to delete' } },
    },
  },
  {
    name: 'transaction_get_stats',
    category: 'transactions',
    description: 'Get income/expense statistics for a date range.',
    scopes: [ApiTokenScope.READ],
    inputSchema: {
      type: 'object',
      required: ['startDate', 'endDate'],
      properties: { startDate: isoDate, endDate: isoDate },
    },
  },
  {
    name: 'statement_import',
    category: 'transactions',
    description:
      'The one-call path for "add this expense/receipt/statement": pass { account: {...match fields, same shape as account_resolve}, transactions: [...] } and it resolves or creates the account, then inserts every transaction against it (each transaction can use `lineItems` with a category name, same as transaction_create). Works for a single transaction too — prefer this over account_resolve + transaction_create. Each transaction is matched against existing ones first (same account, date, amount, similar description); a match is updated in place — filled-in fields and attachment — instead of duplicated, and the response reports `created` vs `merged` counts.',
    scopes: [ApiTokenScope.WRITE],
    inputSchema: {
      type: 'object',
      required: ['transactions'],
      properties: {
        account: {
          type: 'object',
          description:
            'Same shape as account_resolve match fields, plus optional `closingBalance` (the balance printed on the statement; negative if owed on a card/loan) and `closingDate` (YYYY-MM-DD, defaults to the last transaction date). When given, the account balance is set to it on that day, with later transactions added on top.',
        },
        transactions: { type: 'array', items: { type: 'object' } },
      },
    },
  },
  {
    name: 'categories_list',
    category: 'categories',
    description: 'List categories (tree or flat).',
    scopes: [ApiTokenScope.READ],
    inputSchema: {
      type: 'object',
      properties: { type: { type: 'string' }, tree: { type: 'boolean' } },
    },
  },
  {
    name: 'category_create',
    category: 'categories',
    description: 'Create a new category.',
    scopes: [ApiTokenScope.WRITE],
    inputSchema: {
      type: 'object',
      required: ['name', 'type'],
      properties: {
        name: { type: 'string' },
        type: { type: 'string' },
        icon: {
          type: 'string',
          description: 'Built-in icon key (see categories_list for the existing set), or an emoji.',
        },
        iconImage: {
          type: 'string',
          description:
            'Custom icon when no built-in icon key fits: raw SVG markup (e.g. "<svg ...>...</svg>") or a base64 data URI (e.g. "data:image/png;base64,..."). Stored and served back as iconUrl.',
        },
        color: { type: 'string' },
        parentId: { type: 'string' },
      },
    },
  },
  {
    name: 'category_update',
    category: 'categories',
    description: 'Patch an existing category — only the fields you pass are changed.',
    scopes: [ApiTokenScope.WRITE],
    inputSchema: {
      type: 'object',
      required: ['id'],
      properties: {
        id: {
          type: 'string',
          description: 'Category id or slug (from context_list/categories_list)',
        },
        name: { type: 'string' },
        icon: { type: 'string' },
        iconImage: {
          type: 'string',
          description:
            'Raw SVG markup or a base64 data URI — replaces the icon, stored and served back as iconUrl.',
        },
        color: { type: 'string' },
        parentId: { type: 'string', description: 'Category id or slug' },
      },
    },
  },
  {
    name: 'category_delete',
    category: 'categories',
    description:
      'Deactivate a category (soft delete). Default (built-in) categories cannot be deleted. Irreversible via this API.',
    scopes: [ApiTokenScope.ADMIN],
    inputSchema: {
      type: 'object',
      required: ['id'],
      properties: {
        id: {
          type: 'string',
          description: 'Category id or slug (from context_list/categories_list)',
        },
      },
    },
  },
  {
    name: 'category_recalibrate',
    category: 'categories',
    description:
      "Analyze the caller's own categories (default/shared categories are never touched) for duplicate merges, parent/child tree fixes, and icon fixes, in one call. Pass apply:true to also execute the suggestions at/above minConfidence — this call blocks until that apply finishes, so no separate round trip or polling is needed.",
    scopes: [ApiTokenScope.WRITE],
    inputSchema: {
      type: 'object',
      properties: {
        apply: {
          type: 'boolean',
          description:
            'If true, also apply suggestions at/above minConfidence. Default false (analyze only).',
        },
        minConfidence: {
          type: 'number',
          description:
            'Only used when apply:true. Suggestions below this confidence (0-1) are left unapplied. Default 0.85.',
        },
        types: {
          type: 'array',
          items: { type: 'string', enum: ['merge', 'reparent', 'iconFix'] },
          description: 'Which suggestion types to consider. Default all three.',
        },
      },
    },
  },
  {
    name: 'budgets_list',
    category: 'budgets',
    description: 'List all budgets.',
    scopes: [ApiTokenScope.READ],
    inputSchema: { type: 'object', properties: { active: { type: 'boolean' } } },
  },
  {
    name: 'budget_create',
    category: 'budgets',
    description:
      'Create a budget. Pass fields directly for a single budget, or { budgets: [...] } to create many at once (e.g. a full monthly plan across rent/groceries/transport in one call) — each entry takes the same fields as a single call.',
    scopes: [ApiTokenScope.WRITE],
    inputSchema: {
      type: 'object',
      required: ['name', 'amount', 'period', 'startDate'],
      properties: {
        name: { type: 'string' },
        amount: money,
        period: {
          type: 'string',
          enum: ['daily', 'weekly', 'biweekly', 'monthly', 'quarterly', 'yearly', 'custom'],
        },
        type: {
          type: 'string',
          enum: ['overall', 'category', 'tag', 'account', 'group'],
          description:
            'Optional — auto-inferred from whichever *Id field you pass (categoryId→category, tagId→tag, accountId→account, groupId→group), or "overall" if none. Only set this to force "overall" explicitly.',
        },
        categoryId: {
          type: 'string',
          description: 'Category id, slug, or a plain new name to resolve/create',
        },
        tagId: {
          type: 'string',
          description: 'Tag id, slug, or a plain new name to resolve/create',
        },
        accountId: { type: 'string', description: 'Account id or slug (from context_list)' },
        groupId: {
          type: 'string',
          description: 'Group id or slug (from context_list/groups_list)',
        },
        currency: {
          type: 'string',
          description:
            'ISO 4217 code, e.g. "INR". Optional — inferred from accountId\'s account, then your profile currency, if omitted.',
        },
        startDate: isoDate,
        endDate: isoDate,
        alertThreshold: { type: 'number' },
        idempotencyKey: {
          type: 'string',
          description:
            'Optional stable key (e.g. hash of name+period+type) — a repeat call with the same key returns the existing budget instead of creating a duplicate.',
        },
        budgets: {
          type: 'array',
          description: 'Provide this instead of the fields above to create many budgets at once',
          items: { type: 'object' },
        },
      },
    },
  },
  {
    name: 'budget_get_spent',
    category: 'budgets',
    description: 'Get amount spent against a budget.',
    scopes: [ApiTokenScope.READ],
    inputSchema: { type: 'object', required: ['id'], properties: { id: { type: 'string' } } },
  },
  {
    name: 'budget_update',
    category: 'budgets',
    description:
      "Patch an existing budget — only the fields you pass are changed. What it's scoped to (category/account/etc.) is fixed at creation and can't be changed here.",
    scopes: [ApiTokenScope.WRITE],
    inputSchema: {
      type: 'object',
      required: ['id'],
      properties: {
        id: { type: 'string', description: 'Budget id (from budget_create/budgets_list)' },
        name: { type: 'string' },
        amount: money,
        isActive: { type: 'boolean' },
        alertEnabled: { type: 'boolean' },
        alertThreshold: { type: 'number' },
        notes: { type: 'string' },
      },
    },
  },
  {
    name: 'budget_delete',
    category: 'budgets',
    description: 'Deactivate a budget (soft delete). Irreversible via this API.',
    scopes: [ApiTokenScope.WRITE],
    inputSchema: {
      type: 'object',
      required: ['id'],
      properties: {
        id: { type: 'string', description: 'Budget id (from budget_create/budgets_list)' },
      },
    },
  },
  {
    name: 'groups_list',
    category: 'groups',
    description:
      "List all groups. Each includes a `slug` other tools' groupId param accepts in place of the id.",
    scopes: [ApiTokenScope.READ],
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'group_create',
    category: 'groups',
    description: 'Create a new group.',
    scopes: [ApiTokenScope.WRITE],
    inputSchema: {
      type: 'object',
      required: ['name'],
      properties: {
        name: { type: 'string' },
        description: { type: 'string' },
        currency: { type: 'string' },
      },
    },
  },
  {
    name: 'group_update',
    category: 'groups',
    description:
      "Patch an existing group's own fields (name, description, icon, color) — only the fields you pass are changed.",
    scopes: [ApiTokenScope.WRITE],
    inputSchema: {
      type: 'object',
      required: ['id'],
      properties: {
        id: { type: 'string', description: 'Group id or slug (from context_list/groups_list)' },
        name: { type: 'string' },
        description: { type: 'string' },
        icon: { type: 'string' },
        color: { type: 'string' },
      },
    },
  },
  {
    name: 'group_delete',
    category: 'groups',
    description:
      'Deactivate a group (soft delete) — requires admin access to the group. Irreversible via this API.',
    scopes: [ApiTokenScope.ADMIN],
    inputSchema: {
      type: 'object',
      required: ['id'],
      properties: {
        id: { type: 'string', description: 'Group id or slug (from context_list/groups_list)' },
      },
    },
  },
  {
    name: 'group_add_member',
    category: 'groups',
    description: 'Add a member to a group — grants a third party access to this group’s data.',
    scopes: [ApiTokenScope.ADMIN],
    inputSchema: {
      type: 'object',
      required: ['groupId', 'email'],
      properties: {
        groupId: {
          type: 'string',
          description: 'Group id or slug (from context_list/groups_list)',
        },
        email: { type: 'string' },
        role: { type: 'string' },
      },
    },
  },
  {
    name: 'group_create_expense',
    category: 'groups',
    description: 'Create a group expense.',
    scopes: [ApiTokenScope.WRITE],
    inputSchema: {
      type: 'object',
      required: ['groupId', 'amount', 'description', 'paidById'],
      properties: {
        groupId: {
          type: 'string',
          description: 'Group id or slug (from context_list/groups_list)',
        },
        description: { type: 'string' },
        amount: money,
        paidById: { type: 'string' },
        splitType: { type: 'string' },
        splits: { type: 'array', items: { type: 'object' } },
      },
    },
  },
  {
    name: 'group_settle_up',
    category: 'groups',
    description: 'Settle debts between group members — moves money between users.',
    scopes: [ApiTokenScope.ADMIN],
    inputSchema: {
      type: 'object',
      required: ['groupId', 'fromUserId', 'toUserId', 'amount'],
      properties: {
        groupId: {
          type: 'string',
          description: 'Group id or slug (from context_list/groups_list)',
        },
        fromUserId: { type: 'string' },
        toUserId: { type: 'string' },
        amount: money,
      },
    },
  },
  {
    name: 'analytics_summary',
    category: 'analytics',
    description: 'Get financial analytics summary.',
    scopes: [ApiTokenScope.READ],
    inputSchema: {
      type: 'object',
      properties: { startDate: isoDate, endDate: isoDate },
    },
  },
  {
    name: 'analytics_financial_overview',
    category: 'analytics',
    description: 'Get complete financial overview.',
    scopes: [ApiTokenScope.READ],
    inputSchema: { type: 'object', properties: { startDate: isoDate, endDate: isoDate } },
  },
  {
    name: 'analytics_monthly_trends',
    category: 'analytics',
    description: 'Get monthly income/expense trends.',
    scopes: [ApiTokenScope.READ],
    inputSchema: { type: 'object', properties: { months: { type: 'number' } } },
  },
];

const TRANSACTION_PATCH_FIELDS = new Set(
  Object.keys(
    MCP_TOOLS.find((t) => t.name === 'transaction_update')!.inputSchema.properties || {},
  ).filter((key) => key !== 'id' && key !== 'tags'),
);

export const TOOL_PERMISSIONS: Record<string, ApiTokenScope[]> = Object.fromEntries(
  MCP_TOOLS.map((t) => [t.name, t.scopes]),
);

@Injectable()
export class McpService {
  private readonly logger = new Logger(McpService.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly transactionsService: TransactionsService,
    private readonly transactionImportService: TransactionImportService,
    private readonly accountsService: AccountsService,
    private readonly accountMatchingService: AccountMatchingService,
    private readonly categoriesService: CategoriesService,
    private readonly tagsService: TagsService,
    private readonly budgetsService: BudgetsService,
    private readonly groupsService: GroupsService,
    private readonly analyticsService: AnalyticsService,
    private readonly auditService: AuditService,
    private readonly apiTokensService: ApiTokensService,
    private readonly storageService: StorageService,
    private readonly aiService: AiService,
    private readonly jobMonitorService: JobMonitorService,
    @InjectQueue('category-recalibration')
    private readonly recalibrationQueue: Queue<CategoryRecalibrationJobData>,
    @InjectRepository(User) private readonly userRepository: Repository<User>,
  ) {}

  async validateApiKey(apiKey: string): Promise<ApiToken | null> {
    return this.apiTokensService.validateToken(apiKey);
  }

  /**
   * Shared auth for both the legacy REST transport (`x-agent-api-key` header) and the
   * JSON-RPC/OAuth transport (`Authorization: Bearer fms_...`). Only accepts `fms_`
   * prefixed API tokens — OAuth-issued access tokens are stored as API tokens too (see
   * McpOAuthController), so this one check covers both origins. There is no JWT
   * fallback: a stolen user session token must not double as an MCP credential.
   */
  async authenticate(authHeader?: string, apiKeyHeader?: string): Promise<McpSession | null> {
    const raw =
      apiKeyHeader || (authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : undefined);

    if (!raw?.startsWith('fms_')) return null;

    const token = await this.validateApiKey(raw);
    if (!token) return null;

    return {
      user: {
        userId: token.userId,
        email: token.user?.email || 'agent@system',
        role: 'agent',
        subscriptionTier: (token.user as any)?.subscriptionTier || 'enterprise',
      },
      tokenId: token.id,
      permissions: token.scopes,
    };
  }

  hasPermission(token: ApiToken, requiredScopes: ApiTokenScope[]): boolean {
    return this.apiTokensService.hasScope(token, requiredScopes);
  }

  getToolRequiredScopes(toolName: string): ApiTokenScope[] {
    return TOOL_PERMISSIONS[toolName] || [ApiTokenScope.READ];
  }

  /** Legacy REST `/mcp/v1/tools` shape: tools grouped by category. */
  listToolsByCategory() {
    const byCategory = new Map<string, McpToolDef[]>();
    for (const tool of MCP_TOOLS) {
      const list = byCategory.get(tool.category) || [];
      list.push(tool);
      byCategory.set(tool.category, list);
    }
    return {
      tools: Array.from(byCategory.entries()).map(([category, tools]) => ({
        category,
        tools: tools.map((t) => ({
          name: t.name,
          description: t.description,
          requires: t.scopes.includes(ApiTokenScope.ADMIN)
            ? 'admin'
            : t.scopes.includes(ApiTokenScope.WRITE)
              ? 'write'
              : 'read',
        })),
      })),
    };
  }

  /**
   * Trims an Account entity down to what an agent needs to pick/reference one: a slug
   * (derived from the name, not the internal uuid — see `resolveAccountId`, which accepts
   * this same slug back) plus last4, not the full row (icon, color, timestamps, matching
   * metadata, ...). last4 gets the same admin-only unmasking as everywhere else account
   * data is exposed via MCP (see redact.ts's MASK_UNLESS_ADMIN) since this bypasses that
   * generic redactor by flattening straight to a TOON row.
   */
  private toSlimAccount(a: Record<string, any>, isAdmin: boolean) {
    const raw = a.accountNumberLast4 as string | null;
    return {
      slug: slugify(a.name),
      last4: raw ? (isAdmin ? raw : `••••${raw.slice(-4)}`) : '',
    };
  }

  /** Same trimming as `toSlimAccount`, for categories: a slug + type is all a caller needs to resolve one. */
  private toSlimCategory(c: Record<string, any>) {
    return { slug: slugify(c.name), type: c.type ?? c.kind };
  }

  async accountsList(userId: string, session: McpSession) {
    const isAdmin = session.permissions.includes(ApiTokenScope.ADMIN);
    const { accounts } = await this.accountsService.findAll(userId, { limit: MAX_PAGE_SIZE });
    return toToon(
      'accounts',
      accounts.map((a) => this.toSlimAccount(a, isAdmin)),
    );
  }

  async accountGet(userId: string, id: string) {
    // A caller resolving a known account id (e.g. to check on or restore an archived one)
    // should still get it back, not a 404 — findAll/resolveAccountId are what stay
    // active-only, since those are the "what's available for new activity" paths.
    return this.accountsService.findOne(id, userId, { includeInactive: true });
  }

  /**
   * A statement/card match with no `currency` field would otherwise fall through to the
   * `accounts.currency` column default (USD), which is wrong for a user whose accounts
   * are all e.g. INR. Use the currency of their existing accounts instead.
   */
  private async inferUserCurrency(userId: string): Promise<string> {
    const { accounts } = await this.accountsService.findAll(userId, { limit: 1000 });
    if (accounts.length === 0) return 'USD';
    const counts = new Map<string, number>();
    for (const acc of accounts) {
      counts.set(acc.currency, (counts.get(acc.currency) || 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0];
  }

  /**
   * For a parsed statement/email: reuse the existing fuzzy account-matching service
   * (bank name/last4/IFSC/keywords) instead of asking the calling AI to guess. Updates
   * the matched account's alternates/metadata on a hit, or creates a new account from
   * the statement info when nothing matches closely enough.
   */
  async accountMatchOrCreate(
    userId: string,
    data: {
      accountNumberLast4?: string;
      bankName?: string;
      accountHolderName?: string;
      ifscCode?: string;
      branchName?: string;
      keywords?: string[];
      balance?: number;
      currency?: string;
    },
  ) {
    const match = await this.accountMatchingService.findBestMatchingAccount(userId, data);

    if (match) {
      await this.accountMatchingService.updateAccountMetadata(match.account.id, {
        accountNumberLast4: data.accountNumberLast4,
        bankName: data.bankName,
        metadata: data.branchName ? { branchName: data.branchName } : undefined,
      });
      return {
        created: false,
        account: await this.accountsService.findOne(match.account.id, userId),
        confidence: match.confidence,
        matchReason: match.matchReason,
      };
    }

    const last4 = data.accountNumberLast4?.slice(-4);
    const name = data.bankName
      ? `${data.bankName} ${last4 || ''}`.trim()
      : last4
        ? `Card •••${last4}`
        : 'Imported Account';
    const account = await this.accountsService.create(userId, {
      name,
      type: AccountType.BANK,
      balance: data.balance ?? 0,
      currency: data.currency ?? (await this.inferUserCurrency(userId)),
      institution: data.bankName,
      accountNumber: last4,
      ifscCode: data.ifscCode,
      matchingKeywords: data.keywords,
    } as any);
    await this.auditAction(userId, {
      accountId: account.id,
      name: account.name,
      autoCreated: true,
    });

    return { created: true, account, confidence: 0, matchReason: 'No existing account matched' };
  }

  private static readonly ACCOUNT_MATCH_FIELDS = [
    'accountNumberLast4',
    'bankName',
    'accountHolderName',
    'ifscCode',
    'branchName',
    'keywords',
  ];

  /**
   * Single entry point for every account operation: `id` -> get one, statement/email
   * matching fields -> match-or-create, nothing -> list all. Replaces the former
   * separate accounts_list/account_get/account_create/account_match_or_create tools.
   */
  async accountResolve(userId: string, args: Record<string, any>, session: McpSession) {
    if (args?.id) {
      return this.accountGet(userId, args.id);
    }
    const hasMatchFields = McpService.ACCOUNT_MATCH_FIELDS.some((key) => args?.[key] !== undefined);
    if (hasMatchFields) {
      return this.accountMatchOrCreate(userId, args as any);
    }
    return this.accountsList(userId, session);
  }

  /**
   * One call for an entire parsed statement/invoice/mailbox dump: resolves or creates
   * the account from the statement's identifying info, then inserts every transaction
   * against it. `transactions[].accountId` is optional and only needed to override the
   * resolved account for a specific row (e.g. a mixed-account mailbox import).
   */
  async statementImport(
    userId: string,
    data: {
      account?: Parameters<McpService['accountMatchOrCreate']>[1] & {
        closingBalance?: number;
        closingDate?: string;
      };
      transactions: Record<string, any>[];
    },
  ) {
    if ((data.transactions?.length || 0) > MAX_BULK_TRANSACTIONS) {
      throw new HttpException(
        `Too many transactions in one call (${data.transactions.length}, max ${MAX_BULK_TRANSACTIONS}). Split into multiple statement_import calls.`,
        HttpStatus.BAD_REQUEST,
      );
    }

    const { closingBalance, closingDate, ...match } = data.account || {};
    const accountResult = await this.accountMatchOrCreate(userId, match);
    const results = [];
    let merged = 0;
    for (const tx of data.transactions || []) {
      await this.resolveTransactionAccount(userId, tx);
      await this.resolveTransactionCategories(userId, tx);
      await this.resolveTransactionTags(userId, tx);
      const accountId = tx.accountId || accountResult.account.id;
      const duplicateId = await this.findDuplicateTransactionId(userId, accountId, tx);
      if (duplicateId) {
        results.push(await this.mergeIntoExistingTransaction(userId, duplicateId, tx));
        merged += 1;
      } else {
        results.push(
          await this.transactionsService.create(userId, {
            ...tx,
            accountId,
          } as any),
        );
      }
    }
    // The statement's closing balance is the account's real balance on that day.
    const lastDay = (data.transactions || [])
      .map((tx) => parseDate(tx.date))
      .filter((d): d is string => !!d)
      .sort()
      .pop();
    const balanceDate = parseDate(closingDate) ?? lastDay;
    const balanceSet =
      Number.isFinite(Number(closingBalance)) && closingBalance != null && balanceDate
        ? {
            date: balanceDate,
            amount: Number(closingBalance),
            changed: !!(await setBalanceAsOf(
              this.userRepository.manager,
              userId,
              accountResult.account.id,
              balanceDate,
              Number(closingBalance),
            )),
          }
        : undefined;
    await this.auditAction(userId, {
      accountId: accountResult.account.id,
      accountCreated: accountResult.created,
      count: results.length,
      ...(balanceSet && { balanceSet }),
    });
    return {
      ...(balanceSet && { balance: balanceSet }),
      account: accountResult.account,
      accountCreated: accountResult.created,
      accountConfidence: accountResult.confidence,
      created: results.length - merged,
      merged,
      transactions: results,
    };
  }

  async accountUpdateBalance(
    userId: string,
    data: { id: string; amount: number; asOf?: string; reason?: string },
  ) {
    if (data.asOf) {
      const day = parseDate(data.asOf);
      if (!day) throw new HttpException('asOf must be a date (YYYY-MM-DD)', HttpStatus.BAD_REQUEST);
      const id = (await this.resolveAccountId(userId, data.id)) as string;
      const set = await setBalanceAsOf(this.userRepository.manager, userId, id, day, data.amount);
      await this.auditAction(userId, {
        accountId: id,
        asOf: day,
        balanceOnDay: data.amount,
        ...(set && { previousBalance: set.before, newBalance: set.after }),
        reason: data.reason,
      });
      return this.accountsService.findOne(id, userId);
    }
    // The tool contract is "set the balance to `amount`", but AccountsService.updateBalance
    // applies a delta (the transactions flow relies on that), so convert here rather than
    // change semantics under those callers.
    // ponytail: read-then-delta, not atomic. A concurrent transaction between these two
    // calls skews the result; use a single UPDATE ... SET balance = :amount if that shows up.
    const id = (await this.resolveAccountId(userId, data.id)) as string;
    const current = await this.accountsService.findOne(id, userId);
    const delta = data.amount - Number(current.balance ?? 0);
    await this.accountsService.updateBalance(id, delta, userId);
    await this.auditAction(userId, {
      accountId: id,
      previousBalance: Number(current.balance ?? 0),
      newBalance: data.amount,
      reason: data.reason,
    });
    return this.accountsService.findOne(id, userId);
  }

  async accountUpdate(userId: string, data: Record<string, any>) {
    const { id, ...rest } = data;
    const accountId = (await this.resolveAccountId(userId, id)) as string;
    const updated = await this.accountsService.update(accountId, userId, rest as any);
    await this.auditAction(userId, { accountId, name: rest.name });
    return updated;
  }

  /** Archives (soft-deletes) the account — see AccountsService.archive for why this, not a hard delete. */
  async accountDelete(userId: string, id: string) {
    const accountId = (await this.resolveAccountId(userId, id)) as string;
    const archived = await this.accountsService.archive(accountId, userId);
    await this.auditAction(userId, { accountId, archived: true });
    return { deleted: true, id: accountId, account: archived };
  }

  /**
   * `id` needs `includeArchived` here (unlike every other resolveAccountId call) since the
   * whole point is finding an already-archived account by its slug to bring back — the
   * default active-only lookup would never see it.
   */
  async accountRestore(userId: string, id: string) {
    const accountId = (await this.resolveAccountId(userId, id, {
      includeArchived: true,
    })) as string;
    const restored = await this.accountsService.restore(accountId, userId);
    await this.auditAction(userId, { accountId, restored: true });
    return restored;
  }

  async transactionsList(userId: string, args: Record<string, any>) {
    const accountId = args.accountId
      ? await this.resolveAccountId(userId, args.accountId)
      : undefined;
    const categoryId = args.categoryId
      ? await this.resolveCategoryId(userId, args.categoryId, args.type || 'expense', {
          createIfMissing: false,
        })
      : undefined;
    return this.transactionsService.findAll(userId, {
      accountId,
      categoryId,
      type: args.type,
      startDate: args.startDate,
      endDate: args.endDate,
      limit: Math.min(Number(args.limit) || 50, MAX_PAGE_SIZE),
      offset: args.offset,
    });
  }

  private static readonly UUID_RE =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  /**
   * `categoryId` fields take a plain category name too, resolved-or-created against the
   * user's categories — otherwise every new label needs a categories_list + category_create
   * round trip before a transaction can reference it.
   */
  private async resolveCategoryId(
    userId: string,
    value: string | undefined,
    type: string,
    options: { createIfMissing?: boolean } = {},
  ): Promise<string | undefined> {
    if (!value) return undefined;
    if (McpService.UUID_RE.test(value)) return value;

    const targetSlug = slugify(value);
    const matches = await this.categoriesService.findAll(userId, { search: value });
    const exact = matches.find((c: any) => slugify(c.name) === targetSlug);
    if (exact) return exact.id;

    // Filters (transactions_list) must not silently create a category just because the
    // caller typo'd or referenced one that doesn't exist yet.
    if (options.createIfMissing === false) {
      throw new HttpException(
        `No category matching "${value}". Check context_list for existing category slugs.`,
        HttpStatus.BAD_REQUEST,
      );
    }

    // Categories are income or expense kinds; a transfer's category is filed as expense.
    const kind = type === 'income' ? 'income' : 'expense';
    const created = await this.categoriesService.create(userId, { name: value, type: kind } as any);
    return created.id;
  }

  /**
   * `accountId` takes a plain unique account name too, same pattern as `resolveCategoryId` —
   * context_list already returns every account's name in the same call, so a caller with
   * that context shouldn't need a separate account_resolve round trip just to turn a name
   * into an id. Unlike categories, a missing name is NOT auto-created here: an account is
   * financial identity, not a label, so an unmatched name fails with a clear message
   * instead of silently creating a new bank account.
   */
  private async resolveAccountId(
    userId: string,
    value: string | undefined,
    opts: { includeArchived?: boolean } = {},
  ): Promise<string | undefined> {
    if (!value) return undefined;
    if (McpService.UUID_RE.test(value)) return value;

    const targetSlug = slugify(value);
    const { accounts } = await this.accountsService.findAll(userId, {
      searchTerm: value,
      limit: MAX_PAGE_SIZE,
      includeArchived: opts.includeArchived,
    });
    const exact = accounts.find((a) => slugify(a.name) === targetSlug);
    if (exact) return exact.id;
    if (accounts.length === 1) return accounts[0].id;

    throw new HttpException(
      `No account matching "${value}". Check context_list for existing account slugs, or use account_resolve with bank/statement fields to create one.`,
      HttpStatus.BAD_REQUEST,
    );
  }

  private async resolveTransactionAccount(userId: string, tx: Record<string, any>) {
    if (tx.accountId) {
      tx.accountId = await this.resolveAccountId(userId, tx.accountId);
    }
    if (tx.transferToAccountId) {
      tx.transferToAccountId = await this.resolveAccountId(userId, tx.transferToAccountId);
    }
  }

  /**
   * `groupId` takes a plain group name/slug too, same pattern as `resolveAccountId` — no
   * auto-create (a group needs participants to mean anything), so an unmatched name fails
   * with a clear message rather than guessing which group was meant.
   */
  private async resolveGroupId(
    userId: string,
    value: string | undefined,
  ): Promise<string | undefined> {
    if (!value) return undefined;
    if (McpService.UUID_RE.test(value)) return value;

    const targetSlug = slugify(value);
    const groups = await this.groupsService.findAll(userId);
    const exact = groups.find((g: any) => slugify(g.name) === targetSlug);
    if (exact) return exact.id;

    throw new HttpException(
      `No group matching "${value}". Check context_list/groups_list for existing group slugs.`,
      HttpStatus.BAD_REQUEST,
    );
  }

  private async resolveTransactionCategories(userId: string, tx: Record<string, any>) {
    const type = tx.type || 'expense';
    tx.categoryId = await this.resolveCategoryId(userId, tx.categoryId, type);
    if (Array.isArray(tx.lineItems)) {
      for (const item of tx.lineItems) {
        item.categoryId = await this.resolveCategoryId(userId, item.categoryId, type);
      }
    }
  }

  /** Same resolve-or-create pattern as `resolveCategoryId`, but tags have no `type`. */
  private async resolveTagId(userId: string, value: string): Promise<string | undefined> {
    if (!value) return undefined;
    if (McpService.UUID_RE.test(value)) return value;

    const targetSlug = slugify(value);
    const matches = await this.tagsService.search(userId, value);
    const exact = matches.find((t: any) => slugify(t.name) === targetSlug);
    if (exact) return exact.id;

    const created = await this.tagsService.create(userId, { name: value } as any);
    return created.id;
  }

  /**
   * The tool schema exposes `tags` as plain names (or ids) for the AI to fill in without a
   * separate lookup call; the entity/service layer only understands `tagIds`. Resolves and
   * renames the field here so every write path gets tag support for free.
   */
  private async resolveTransactionTags(userId: string, tx: Record<string, any>) {
    if (!Array.isArray(tx.tags) || tx.tags.length === 0) return;

    const resolved = await Promise.all(
      tx.tags.map((name: string) => this.resolveTagId(userId, name)),
    );
    const existingIds = Array.isArray(tx.tagIds) ? tx.tagIds : [];
    tx.tagIds = [...new Set([...existingIds, ...resolved.filter(Boolean)])];
    delete tx.tags;
  }

  /**
   * Finds an existing transaction that looks like the same real-world purchase (same
   * account, ~same date/amount/description) so a retried or re-described AI call updates
   * that record instead of creating a second one. Mirrors the check the statement-review
   * UI already runs, reused here for the MCP write path.
   */
  private async findDuplicateTransactionId(
    userId: string,
    accountId: string | undefined,
    tx: Record<string, any>,
  ): Promise<string | null> {
    if (!accountId || !tx.date || tx.amount === undefined || tx.amount === null) return null;
    const check = await this.transactionImportService.checkDuplicate(userId, accountId, {
      date: tx.date,
      description: tx.description || '',
      amount: Number(tx.amount),
      type: tx.type === 'income' ? 'credit' : 'debit',
    } as any);
    return check.isDuplicate ? (check.duplicateId ?? null) : null;
  }

  /**
   * Backfills an already-existing transaction instead of inserting a duplicate row: fills
   * in fields the existing record is still missing and attaches any new invoice image.
   */
  private async mergeIntoExistingTransaction(
    userId: string,
    duplicateId: string,
    tx: Record<string, any>,
    attachment?: string,
  ) {
    const existing: any = await this.transactionsService.findOne(duplicateId, userId);
    const patch: Record<string, any> = {};

    if (!existing.categoryId && tx.categoryId) patch.categoryId = tx.categoryId;
    if (!existing.notes && tx.notes) patch.notes = tx.notes;
    if (!existing.location && tx.location) patch.location = tx.location;
    if (!existing.aiDisplayName && tx.aiDisplayName) patch.aiDisplayName = tx.aiDisplayName;
    if (!existing.aiIconKey && tx.aiIconKey) patch.aiIconKey = tx.aiIconKey;
    if (!existing.merchantName && tx.merchantName) patch.merchantName = tx.merchantName;
    if (!existing.lineItems?.length && tx.lineItems?.length) patch.lineItems = tx.lineItems;
    if (Array.isArray(tx.tagIds) && tx.tagIds.length > 0) {
      const existingTagIds = (existing.tags || []).map((t: any) => t.id);
      const mergedTagIds = [...new Set([...existingTagIds, ...tx.tagIds])];
      if (mergedTagIds.length !== existingTagIds.length) patch.tagIds = mergedTagIds;
    }

    let updated: any = existing;
    if (Object.keys(patch).length > 0) {
      updated = await this.transactionsService.update(duplicateId, userId, patch as any);
    }
    if (attachment) {
      updated = await this.attachInlineImage(userId, duplicateId, attachment, 'invoice');
    }

    return { ...updated, duplicate: true, matchedTransactionId: duplicateId };
  }

  /**
   * Creates one transaction, or many in a single call when `transactions` is an array
   * (e.g. an AI dumping everything it found across a mailbox in one shot). Merged from
   * the former separate transaction_create/transactions_bulk_create tools. Each one is
   * checked against existing transactions first — a match updates that record instead of
   * inserting a duplicate.
   */
  async transactionCreate(
    userId: string,
    data: Record<string, any> & { transactions?: Record<string, any>[] },
  ) {
    if (Array.isArray(data.transactions)) {
      if (data.transactions.length > MAX_BULK_TRANSACTIONS) {
        throw new HttpException(
          `Too many transactions in one call (${data.transactions.length}, max ${MAX_BULK_TRANSACTIONS}). Split into multiple calls.`,
          HttpStatus.BAD_REQUEST,
        );
      }
      const results = [];
      for (const tx of data.transactions) {
        const { attachment, ...txRest } = tx;
        await this.resolveTransactionAccount(userId, txRest);
        await this.resolveTransactionCategories(userId, txRest);
        await this.resolveTransactionTags(userId, txRest);
        const duplicateId = await this.findDuplicateTransactionId(userId, txRest.accountId, txRest);
        let created: any;
        if (duplicateId) {
          created = await this.mergeIntoExistingTransaction(
            userId,
            duplicateId,
            txRest,
            attachment,
          );
        } else {
          created = await this.transactionsService.create(userId, txRest as any);
          if (txRest.split) {
            await this.resolveSplitGroupId(userId, txRest.split);
            await this.groupsService.splitTransaction(userId, created.id, txRest.split as any);
          }
          if (attachment) {
            created = await this.attachInlineImage(userId, created.id, attachment, 'invoice');
          }
        }
        results.push(created);
      }
      await this.auditAction(userId, { count: results.length });
      return { created: results.length, transactions: results };
    }

    const { attachment, ...rest } = data;
    await this.resolveTransactionAccount(userId, rest);
    await this.resolveTransactionCategories(userId, rest);
    await this.resolveTransactionTags(userId, rest);
    const duplicateId = await this.findDuplicateTransactionId(userId, rest.accountId, rest);
    let transaction: any;
    if (duplicateId) {
      transaction = await this.mergeIntoExistingTransaction(userId, duplicateId, rest, attachment);
    } else {
      transaction = await this.transactionsService.create(userId, rest as any);
      if (rest.split) {
        await this.resolveSplitGroupId(userId, rest.split);
        await this.groupsService.splitTransaction(userId, transaction.id, rest.split as any);
      }
      if (attachment) {
        transaction = await this.attachInlineImage(userId, transaction.id, attachment, 'invoice');
      }
    }
    await this.auditAction(userId, {
      transactionId: transaction.id,
      amount: data.amount,
      description: data.description,
    });
    return transaction;
  }

  /**
   * Patches an existing transaction. Only fields actually present in `data` are touched —
   * `accountId`/`categoryId` are resolved (slug-or-id, same as transaction_create) only when
   * given, since the underlying update does a plain `Object.assign` and an explicit
   * `undefined` there would wipe the existing value instead of leaving it alone. Pass
   * `categoryId: null` to clear the category. `tags: []` clears all tags; omit `tags`
   * entirely to leave them untouched.
   */
  async transactionUpdate(userId: string, data: Record<string, any>) {
    const { id, patch } = await this.prepareTransactionPatch(userId, data);
    const updated = await this.transactionsService.update(id, userId, patch as any);
    await this.auditAction(userId, { transactionId: id, ...patch });
    return updated;
  }

  /**
   * Shared by transaction_update and transactions_bulk_apply. Keeps only the fields the
   * transaction_update schema declares — the service does a plain `Object.assign`, so an
   * undeclared key (userId, deletedAt, ...) must never reach it.
   */
  private async prepareTransactionPatch(userId: string, data: Record<string, any>) {
    const { id, tags, ...raw } = data;
    const rest: Record<string, any> = Object.fromEntries(
      Object.entries(raw).filter(([key]) => TRANSACTION_PATCH_FIELDS.has(key)),
    );
    if (rest.accountId !== undefined) {
      rest.accountId = await this.resolveAccountId(userId, rest.accountId);
    }
    if (rest.transferToAccountId) {
      rest.transferToAccountId = await this.resolveAccountId(userId, rest.transferToAccountId);
    }
    if (rest.categoryId !== undefined && rest.categoryId !== null) {
      rest.categoryId = await this.resolveCategoryId(
        userId,
        rest.categoryId,
        rest.type || 'expense',
      );
    }
    if (Array.isArray(rest.lineItems)) {
      for (const item of rest.lineItems) {
        item.categoryId = await this.resolveCategoryId(
          userId,
          item.categoryId,
          rest.type || 'expense',
        );
      }
    }
    if (tags !== undefined) {
      if (Array.isArray(tags) && tags.length > 0) {
        rest.tags = tags;
        await this.resolveTransactionTags(userId, rest);
      } else {
        rest.tagIds = [];
      }
    }
    return { id: id as string, patch: rest };
  }

  /**
   * Many patches and/or deletes in one call. Deletes need the same admin scope as
   * transaction_delete. Per-item failures (bad category, missing id) come back in
   * `errors` — the rest still apply.
   */
  async transactionsBulkApply(userId: string, args: Record<string, any>, session: McpSession) {
    const updates: Record<string, any>[] = Array.isArray(args.updates) ? args.updates : [];
    const deleteIds: string[] = Array.isArray(args.deleteIds) ? args.deleteIds : [];
    if (updates.length + deleteIds.length === 0) {
      throw new HttpException('Provide updates and/or deleteIds', HttpStatus.BAD_REQUEST);
    }
    if (updates.length > MAX_BULK_TRANSACTIONS || deleteIds.length > MAX_BULK_TRANSACTIONS) {
      throw new HttpException(
        `Too many items (max ${MAX_BULK_TRANSACTIONS} updates and ${MAX_BULK_TRANSACTIONS} deletes per call). Split into multiple calls.`,
        HttpStatus.BAD_REQUEST,
      );
    }
    if (deleteIds.length > 0 && !session.permissions.includes(ApiTokenScope.ADMIN)) {
      throw new HttpException('deleteIds requires an admin-scoped token', HttpStatus.FORBIDDEN);
    }

    const prepared: { id: string }[] = [];
    const resolveErrors: { id: string; error: string }[] = [];
    for (const update of updates) {
      try {
        const { id, patch } = await this.prepareTransactionPatch(userId, update);
        prepared.push({ id, ...patch });
      } catch (error) {
        resolveErrors.push({ id: update.id, error: (error as Error).message });
      }
    }

    const result = await this.transactionsService.bulkApply(userId, {
      updates: prepared as any,
      deleteIds,
    });
    await this.auditAction(userId, {
      updatedCount: result.updatedCount,
      deletedCount: result.deletedCount,
    });
    const errors = [...resolveErrors, ...(result.errors || [])];
    return { ...result, errors: errors.length > 0 ? errors : undefined };
  }

  async transactionDelete(userId: string, id: string) {
    const deleted = await this.transactionsService.remove(id, userId);
    await this.auditAction(userId, { transactionId: id, deleted: true });
    return { deleted: true, id, transaction: deleted };
  }

  /** `split.groupId` accepts a slug too, same as everywhere else a groupId appears — `newGroup` is untouched, it's a creation payload, not a reference. */
  private async resolveSplitGroupId(userId: string, split: Record<string, any>) {
    if (split.groupId) {
      split.groupId = await this.resolveGroupId(userId, split.groupId);
    }
  }

  /** Decodes an inline invoice/receipt image and attaches it via the normal attachment pipeline. */
  private async attachInlineImage(
    userId: string,
    transactionId: string,
    image: string,
    baseName: string,
  ) {
    const file = this.decodeInlineImage(image, 'attachment', baseName);
    return this.transactionsService.addAttachments(transactionId, userId, [file]);
  }

  /**
   * Single call for everything an agent needs to fill in a transaction without follow-up
   * lookups: categories, accounts, and groups (with member ids) — the latter ordered
   * most-recently-used first so "who paid" resolves to a sensible default without asking
   * the user. Categories and accounts come back as a compact TOON block (one header line +
   * one line per row, no repeated field names) keyed by a `slug` derived from the name, not
   * the internal uuid — categoryId/accountId on transaction_create both accept that same
   * slug directly (see resolveCategoryId/resolveAccountId), so the id is never needed at
   * all for this flow. Accounts being in this same call means account_resolve is only
   * needed for an id-lookup or a statement/bank-field match-or-create, never just to list
   * what accounts exist.
   */
  async contextList(userId: string, session: McpSession) {
    const isAdmin = session.permissions.includes(ApiTokenScope.ADMIN);
    const [categories, accountsResult, groups] = await Promise.all([
      this.categoriesService.findTree(userId),
      this.accountsService.findAll(userId, { limit: MAX_PAGE_SIZE }),
      this.groupsService.findAllWithMembers(userId, { sortByRecent: true }),
    ]);
    return {
      categories: toToon(
        'categories',
        categories.map((c: any) => this.toSlimCategory(c)),
      ),
      accounts: toToon(
        'accounts',
        accountsResult.accounts.map((a) => this.toSlimAccount(a, isAdmin)),
      ),
      // Kept as full records (unlike categories/accounts): a split/settle-up needs each
      // member's real id, which a name-derived slug can't safely stand in for. Each group
      // still gets a `slug` alongside its id so groupId can be passed either way.
      groups: groups.map((g: any) => ({ ...g, slug: slugify(g.name) })),
    };
  }

  async transactionGetStats(userId: string, data: { startDate: string; endDate: string }) {
    return this.transactionsService.getStats(
      userId,
      new Date(data.startDate),
      new Date(data.endDate),
    );
  }

  async categoriesList(userId: string, args: { type?: string; tree?: boolean }) {
    const { type, tree = true } = args;
    const categories = tree
      ? await this.categoriesService.findTree(userId)
      : await this.categoriesService.findAll(userId, type ? { type } : {});
    // `slug` is additive here (id/icon/color/etc. stay, unlike context_list's stripped-down
    // view) so this tool still works for category management (e.g. picking an icon), while
    // giving every other tool's categoryId param a short, guessable value to pass instead of
    // the uuid.
    return categories.map((c: any) => ({ ...c, slug: slugify(c.name) }));
  }

  async categoryCreate(userId: string, data: Record<string, any>) {
    const { iconImage, ...rest } = data;
    if (iconImage) {
      rest.iconUrl = await this.uploadCategoryIcon(iconImage);
    }
    const category = await this.categoriesService.create(userId, rest as any);
    await this.auditAction(userId, { categoryId: category.id, name: data.name, type: data.type });
    return category;
  }

  async categoryUpdate(userId: string, data: Record<string, any>) {
    const { id, iconImage, ...rest } = data;
    const categoryId = (await this.resolveCategoryId(userId, id, rest.type || 'expense', {
      createIfMissing: false,
    })) as string;
    if (iconImage) {
      rest.iconUrl = await this.uploadCategoryIcon(iconImage);
    }
    if (rest.parentId) {
      rest.parentId = await this.resolveCategoryId(userId, rest.parentId, rest.type || 'expense', {
        createIfMissing: false,
      });
    }
    const updated = await this.categoriesService.update(categoryId, userId, rest as any);
    await this.auditAction(userId, { categoryId, name: rest.name });
    return updated;
  }

  async categoryDelete(userId: string, id: string) {
    const categoryId = (await this.resolveCategoryId(userId, id, 'expense', {
      createIfMissing: false,
    })) as string;
    const deleted = await this.categoriesService.remove(categoryId, userId);
    await this.auditAction(userId, { categoryId, deleted: true });
    return { deleted: true, id: categoryId, category: deleted };
  }

  async categoryRecalibrate(
    userId: string,
    args: {
      apply?: boolean;
      minConfidence?: number;
      types?: Array<'merge' | 'reparent' | 'iconFix'>;
    },
  ) {
    const { apply = false, minConfidence = 0.85, types } = args;

    const analysis = await this.aiService.analyzeCategories(userId);
    const filtered = {
      merges: !types || types.includes('merge') ? analysis.merges : [],
      reparents: !types || types.includes('reparent') ? analysis.reparents : [],
      iconFixes: !types || types.includes('iconFix') ? analysis.iconFixes : [],
    };

    if (!apply) {
      return { analysis: filtered, applied: null };
    }

    const actions: RecalibrationAction[] = [
      ...filtered.merges
        .filter((m) => m.confidence >= minConfidence)
        .map((m) => ({ type: 'merge' as const, ...m })),
      ...filtered.reparents
        .filter((r) => r.confidence >= minConfidence)
        .map((r) => ({ type: 'reparent' as const, ...r })),
      ...filtered.iconFixes
        .filter((f) => f.confidence >= minConfidence)
        .map((f) => ({ type: 'iconFix' as const, ...f })),
    ];

    if (actions.length === 0) {
      return { analysis: filtered, applied: { applied: [], skipped: [] } };
    }

    // Route through the same background job (and its audit trail) as the REST apply
    // endpoint, but wait for it to finish server-side so this single MCP call returns the
    // final applied/skipped result — no separate poll round trip for the caller.
    const monitorJob = await this.jobMonitorService.createJob(
      JobKind.CATEGORY_RECALIBRATION,
      userId,
      { actionCount: actions.length, source: 'mcp' },
    );
    const job = await this.recalibrationQueue.add(
      'apply-recalibration',
      { userId, actions },
      { jobId: monitorJob.id },
    );
    const result = await job.finished();

    await this.auditAction(userId, {
      tool: 'category_recalibrate',
      appliedCount: result.applied.length,
      skippedCount: result.skipped.length,
    });

    return { analysis: filtered, applied: result };
  }

  /**
   * Decodes raw SVG markup or a base64 data URI (e.g. "data:image/jpeg;base64,...") into a
   * Multer-shaped file, so callers that only receive a JSON string over MCP can still reuse
   * the normal multipart-upload plumbing (StorageService, addAttachments, ...).
   */
  private decodeInlineImage(
    input: string,
    fieldName: string,
    baseName: string,
  ): Express.Multer.File {
    const trimmed = input.trim();
    let buffer: Buffer;
    let mimetype: string;
    let extension: string;

    const dataUriMatch = trimmed.match(/^data:([^;,]+)(;base64)?,(.*)$/s);
    if (dataUriMatch) {
      const [, mime, isBase64, payload] = dataUriMatch;
      mimetype = mime;
      buffer = isBase64
        ? Buffer.from(payload, 'base64')
        : Buffer.from(decodeURIComponent(payload), 'utf-8');
      extension = mimetype === 'image/svg+xml' ? 'svg' : mimetype.split('/')[1] || 'bin';
    } else if (/^<\?xml|^<svg/i.test(trimmed)) {
      mimetype = 'image/svg+xml';
      buffer = Buffer.from(trimmed, 'utf-8');
      extension = 'svg';
    } else {
      throw new HttpException(
        `${fieldName} must be raw SVG markup or a base64 data URI`,
        HttpStatus.BAD_REQUEST,
      );
    }

    return {
      buffer,
      originalname: `${baseName}.${extension}`,
      mimetype,
      size: buffer.length,
    } as Express.Multer.File;
  }

  /**
   * Stores a custom category icon (SVG markup or base64 data URI) via the configured
   * StorageProvider (S3 in prod), and returns the public URL to save as Category.iconUrl.
   */
  private async uploadCategoryIcon(iconImage: string): Promise<string> {
    const file = this.decodeInlineImage(iconImage, 'iconImage', 'icon');
    const stored = await this.storageService.storeUploadedFile(file, { folder: 'category-icons' });
    return stored.url;
  }

  async budgetsList(userId: string, args: { active?: boolean }) {
    if (args.active) {
      return this.budgetsService.findActive(userId);
    }
    return this.budgetsService.findAll(userId);
  }

  /**
   * Creates one budget, or many in a single call when `budgets` is an array (e.g. a full
   * monthly plan across several categories). Mirrors transactionCreate's batch shape.
   */
  async budgetCreate(
    userId: string,
    data: Record<string, any> & { budgets?: Record<string, any>[] },
  ) {
    if (Array.isArray(data.budgets)) {
      if (data.budgets.length > MAX_BULK_BUDGETS) {
        throw new HttpException(
          `Too many budgets in one call (${data.budgets.length}, max ${MAX_BULK_BUDGETS}). Split into multiple calls.`,
          HttpStatus.BAD_REQUEST,
        );
      }
      const results = [];
      for (const b of data.budgets) {
        await this.resolveBudgetRefs(userId, b);
        results.push(await this.budgetsService.create(userId, b as any));
      }
      await this.auditAction(userId, { count: results.length });
      return { created: results.length, budgets: results };
    }

    await this.resolveBudgetRefs(userId, data);
    const budget = await this.budgetsService.create(userId, data as any);
    await this.auditAction(userId, { budgetId: budget.id, name: data.name, amount: data.amount });
    return budget;
  }

  async budgetGetSpent(userId: string, id: string) {
    return this.budgetsService.findOne(id, userId);
  }

  async budgetUpdate(userId: string, data: Record<string, any>) {
    const { id, ...rest } = data;
    const updated = await this.budgetsService.update(id, userId, rest as any);
    await this.auditAction(userId, { budgetId: id, name: rest.name });
    return updated;
  }

  async budgetDelete(userId: string, id: string) {
    const deleted = await this.budgetsService.remove(id, userId);
    await this.auditAction(userId, { budgetId: id, deleted: true });
    return { deleted: true, id, budget: deleted };
  }

  /** categoryId/accountId/groupId/tagId on a budget all accept a slug too, same as transaction_create. */
  private async resolveBudgetRefs(userId: string, b: Record<string, any>) {
    if (b.categoryId) b.categoryId = await this.resolveCategoryId(userId, b.categoryId, 'expense');
    if (b.accountId) b.accountId = await this.resolveAccountId(userId, b.accountId);
    if (b.groupId) b.groupId = await this.resolveGroupId(userId, b.groupId);
    if (b.tagId) b.tagId = await this.resolveTagId(userId, b.tagId);
  }

  async groupsList(userId: string) {
    const groups = await this.groupsService.findAll(userId);
    // Additive, like categoriesList's slug — member ids stay untouched (a split/settle-up
    // needs the real member id, not a name-derived guess), only the group's own identifier
    // gets a short form other tools can accept instead of its uuid.
    return groups.map((g: any) => ({ ...g, slug: slugify(g.name) }));
  }

  async groupCreate(userId: string, data: Record<string, any>) {
    const group = await this.groupsService.create(userId, data as any);
    await this.auditAction(userId, { groupId: group.id, name: data.name });
    return group;
  }

  async groupUpdate(userId: string, data: Record<string, any>) {
    const { id, ...rest } = data;
    const groupId = (await this.resolveGroupId(userId, id)) as string;
    const updated = await this.groupsService.update(groupId, userId, rest as any);
    await this.auditAction(userId, { groupId, name: rest.name });
    return updated;
  }

  async groupDelete(userId: string, id: string) {
    const groupId = (await this.resolveGroupId(userId, id)) as string;
    const deleted = await this.groupsService.remove(groupId, userId);
    await this.auditAction(userId, { groupId, deleted: true });
    return { deleted: true, id: groupId, group: deleted };
  }

  async groupAddMember(userId: string, data: { groupId: string; email: string; role?: string }) {
    const groupId = (await this.resolveGroupId(userId, data.groupId)) as string;
    // ledger_group_members.user_id is a uuid column — an email goes in as a cast error and
    // surfaces as a raw Postgres message, so resolve it to a real user first.
    const invitee = await this.userRepository.findOne({ where: { email: data.email } });
    if (!invitee) {
      throw new HttpException(
        `No FMS user with email ${data.email}. They need an account before they can join a group.`,
        HttpStatus.BAD_REQUEST,
      );
    }

    const member = await this.groupsService.addMember(groupId, userId, {
      userId: invitee.id,
      role: data.role as any,
    });
    await this.auditAction(userId, { groupId, email: data.email, role: data.role });
    return member;
  }

  async groupCreateExpense(userId: string, data: Record<string, any>) {
    const groupId = (await this.resolveGroupId(userId, data.groupId)) as string;
    const expense = await this.groupsService.addTransaction(groupId, userId, {
      ...data,
      groupId,
    } as any);
    await this.auditAction(userId, {
      groupId,
      amount: data.amount,
      description: data.description,
    });
    return expense;
  }

  async groupSettleUp(
    userId: string,
    data: { groupId: string; fromUserId: string; toUserId: string; amount: number },
  ) {
    const groupId = (await this.resolveGroupId(userId, data.groupId)) as string;
    const settlement = await this.groupsService.settleUp(groupId, userId, {
      fromUserId: data.fromUserId,
      toUserId: data.toUserId,
      amount: data.amount,
    } as any);
    await this.auditAction(userId, {
      groupId,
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

  /**
   * Single dispatch point for every MCP tool call (used by both the legacy REST
   * `/mcp/call` route and the JSON-RPC `tools/call` transport), so redaction is
   * applied exactly once regardless of which transport the caller used.
   */
  /**
   * Single entry point for both transports. Keeps internal failures (driver errors, cast
   * errors, stack traces) out of the client-visible response — only messages we raised
   * deliberately as HttpException are safe to pass through.
   */
  async callToolSafely(tool: string, args: Record<string, any>, session: McpSession) {
    try {
      return await this.callTool(tool, args, session);
    } catch (error) {
      if (error instanceof HttpException) throw error;
      this.logger.error(
        `MCP tool ${tool} failed for user ${session.user.userId}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw new HttpException('Tool execution failed', HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  async callTool(tool: string, args: Record<string, any>, session: McpSession) {
    const userId = session.user.userId;
    let result: any;

    switch (tool) {
      case 'context_list':
        result = await this.contextList(userId, session);
        break;
      case 'account_resolve':
        result = await this.accountResolve(userId, args || {}, session);
        break;
      case 'account_update_balance':
        result = await this.accountUpdateBalance(userId, args as any);
        break;
      case 'account_update':
        result = await this.accountUpdate(userId, args as any);
        break;
      case 'account_delete':
        result = await this.accountDelete(userId, args.id);
        break;
      case 'account_restore':
        result = await this.accountRestore(userId, args.id);
        break;
      case 'transactions_list':
        result = await this.transactionsList(userId, args || {});
        break;
      case 'transaction_create':
        result = await this.transactionCreate(userId, args as any);
        break;
      case 'transaction_update':
        result = await this.transactionUpdate(userId, args as any);
        break;
      case 'transaction_delete':
        result = await this.transactionDelete(userId, args.id);
        break;
      case 'transactions_bulk_apply':
        result = await this.transactionsBulkApply(userId, args || {}, session);
        break;
      case 'transaction_get_stats':
        result = await this.transactionGetStats(userId, args as any);
        break;
      case 'statement_import':
        result = await this.statementImport(userId, args as any);
        break;
      case 'categories_list':
        result = await this.categoriesList(userId, args || {});
        break;
      case 'category_create':
        result = await this.categoryCreate(userId, args as any);
        break;
      case 'category_update':
        result = await this.categoryUpdate(userId, args as any);
        break;
      case 'category_delete':
        result = await this.categoryDelete(userId, args.id);
        break;
      case 'category_recalibrate':
        result = await this.categoryRecalibrate(userId, args || {});
        break;
      case 'budgets_list':
        result = await this.budgetsList(userId, args || {});
        break;
      case 'budget_create':
        result = await this.budgetCreate(userId, args as any);
        break;
      case 'budget_update':
        result = await this.budgetUpdate(userId, args as any);
        break;
      case 'budget_delete':
        result = await this.budgetDelete(userId, args.id);
        break;
      case 'budget_get_spent':
        result = await this.budgetGetSpent(userId, args.id);
        break;
      case 'groups_list':
        result = await this.groupsList(userId);
        break;
      case 'group_create':
        result = await this.groupCreate(userId, args as any);
        break;
      case 'group_update':
        result = await this.groupUpdate(userId, args as any);
        break;
      case 'group_delete':
        result = await this.groupDelete(userId, args.id);
        break;
      case 'group_add_member':
        result = await this.groupAddMember(userId, args as any);
        break;
      case 'group_create_expense':
        result = await this.groupCreateExpense(userId, args as any);
        break;
      case 'group_settle_up':
        result = await this.groupSettleUp(userId, args as any);
        break;
      case 'analytics_summary':
        result = await this.analyticsSummary(userId, args as any);
        break;
      case 'analytics_financial_overview':
        result = await this.analyticsFinancialOverview(userId, args as any);
        break;
      case 'analytics_monthly_trends':
        result = await this.analyticsMonthlyTrends(userId, args);
        break;
      default:
        throw new HttpException(`Unknown tool: ${tool}`, HttpStatus.BAD_REQUEST);
    }

    const maskBalances = this.configService.get<string>('MCP_MASK_BALANCES', 'true') !== 'false';
    return redactMcpResult(result, session.permissions as ApiTokenScope[], maskBalances);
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

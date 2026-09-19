import { HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TransactionsService } from '@modules/transactions/transactions.service';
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
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AccountType, ApiToken, ApiTokenScope, User } from '@database/entities';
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
  description: 'Always >= 0; direction comes from `type` (income/expense), not the sign',
};

// Each transaction.create() runs its own DB transaction plus synchronous post-create
// side effects (categorization, pattern detection, audit log) — observed at ~5-10s each
// in dev. A caller dumping "everything in one mailbox" must page past this rather than
// risk a request that runs for minutes and blows through any reasonable proxy timeout.
const MAX_BULK_TRANSACTIONS = 200;
const MAX_BULK_BUDGETS = 50;
const MAX_PAGE_SIZE = 1000;
const isoDate = { type: 'string', description: 'ISO 8601 date' };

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
      'One call for everything needed to fill in a transaction: your categories (tree) and your groups with full member lists (most recently used group first). Call this before transaction_create whenever you need to resolve a category, group, or "who paid" to an id — avoids separate categories_list/groups_list round trips.',
    scopes: [ApiTokenScope.READ],
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'account_resolve',
    category: 'accounts',
    description:
      'One tool for every account lookup: pass `id` to get one account; pass statement/email fields (bankName, accountNumberLast4, ifscCode, accountHolderName, branchName, keywords) to match against existing accounts and auto-create one if nothing matches closely enough; pass nothing to list all accounts.',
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
    description: 'Overwrite an account’s cached balance directly.',
    scopes: [ApiTokenScope.ADMIN],
    inputSchema: {
      type: 'object',
      required: ['id', 'amount'],
      properties: { id: { type: 'string' }, amount: money, reason: { type: 'string' } },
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
        accountId: { type: 'string' },
        categoryId: { type: 'string' },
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
      "Create a transaction. Pass fields directly for a single transaction — use `lineItems` (each with amount, description, optional categoryId) to record one invoice as ONE transaction with categorized line items, not several transactions. Or pass { transactions: [...] } to create many independent transactions in one call. Every `categoryId` (top-level and per line item) also accepts a plain category name — it is resolved against the user's categories or created if it doesn't exist yet, so you don't need categories_list/category_create first. Before inserting, each transaction is matched against existing ones on the same account (same date, amount, and a similar description) — a match is treated as the same real-world purchase: any fields it's missing (category, notes, aiDisplayName/aiIconKey) get filled in and any `attachment` gets attached, instead of creating a second row. The response for a matched one carries `duplicate: true` and `matchedTransactionId` — check for that rather than assuming a fresh id means a new row was made. Safe to retry with the same details after a failed call.",
    scopes: [ApiTokenScope.WRITE],
    inputSchema: {
      type: 'object',
      properties: {
        accountId: {
          type: 'string',
          description:
            'Required for a single transaction — resolve it first with account_resolve or context_list. Omit only when using `transactions` for a bulk create, where each item must carry its own accountId.',
        },
        categoryId: {
          type: 'string',
          description: 'Category id, or a plain name to resolve/create',
        },
        amount: money,
        description: { type: 'string' },
        date: isoDate,
        type: { type: 'string', enum: ['income', 'expense'] },
        notes: { type: 'string' },
        tags: {
          type: 'array',
          items: { type: 'string' },
          description: 'Tag names (or ids) — each is resolved against the user\'s tags or created if it doesn\'t exist yet, so you don\'t need a separate tag lookup first.',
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
                description: 'Category id, or a plain name to resolve/create',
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
            'Optional — attach this transaction to a group/person split at creation time instead of a separate call. Use context_list first to get groupId and member ids. Provide exactly one of groupId or newGroup.',
          properties: {
            groupId: { type: 'string', description: 'Existing group id, from context_list' },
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
        account: { type: 'object', description: 'Same shape as account_resolve match fields' },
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
        categoryId: { type: 'string' },
        tagId: { type: 'string' },
        accountId: { type: 'string' },
        groupId: { type: 'string' },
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
    name: 'groups_list',
    category: 'groups',
    description: 'List all groups.',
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
    name: 'group_add_member',
    category: 'groups',
    description: 'Add a member to a group — grants a third party access to this group’s data.',
    scopes: [ApiTokenScope.ADMIN],
    inputSchema: {
      type: 'object',
      required: ['groupId', 'email'],
      properties: {
        groupId: { type: 'string' },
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
        groupId: { type: 'string' },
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
        groupId: { type: 'string' },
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

  async accountsList(userId: string, _args: Record<string, any>) {
    return this.accountsService.findAll(userId, {});
  }

  async accountGet(userId: string, id: string) {
    return this.accountsService.findOne(id, userId);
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
  async accountResolve(userId: string, args: Record<string, any>) {
    if (args?.id) {
      return this.accountGet(userId, args.id);
    }
    const hasMatchFields = McpService.ACCOUNT_MATCH_FIELDS.some((key) => args?.[key] !== undefined);
    if (hasMatchFields) {
      return this.accountMatchOrCreate(userId, args as any);
    }
    return this.accountsList(userId, {});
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
      account?: Parameters<McpService['accountMatchOrCreate']>[1];
      transactions: Record<string, any>[];
    },
  ) {
    if ((data.transactions?.length || 0) > MAX_BULK_TRANSACTIONS) {
      throw new HttpException(
        `Too many transactions in one call (${data.transactions.length}, max ${MAX_BULK_TRANSACTIONS}). Split into multiple statement_import calls.`,
        HttpStatus.BAD_REQUEST,
      );
    }

    const accountResult = await this.accountMatchOrCreate(userId, data.account || {});
    const results = [];
    let merged = 0;
    for (const tx of data.transactions || []) {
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
    await this.auditAction(userId, {
      accountId: accountResult.account.id,
      accountCreated: accountResult.created,
      count: results.length,
    });
    return {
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
    data: { id: string; amount: number; reason?: string },
  ) {
    // The tool contract is "set the balance to `amount`", but AccountsService.updateBalance
    // applies a delta (the transactions flow relies on that), so convert here rather than
    // change semantics under those callers.
    // ponytail: read-then-delta, not atomic. A concurrent transaction between these two
    // calls skews the result; use a single UPDATE ... SET balance = :amount if that shows up.
    const current = await this.accountsService.findOne(data.id, userId);
    const delta = data.amount - Number(current.balance ?? 0);
    await this.accountsService.updateBalance(data.id, delta, userId);
    await this.auditAction(userId, {
      accountId: data.id,
      previousBalance: Number(current.balance ?? 0),
      newBalance: data.amount,
      reason: data.reason,
    });
    return this.accountsService.findOne(data.id, userId);
  }

  async transactionsList(userId: string, args: Record<string, any>) {
    return this.transactionsService.findAll(userId, {
      accountId: args.accountId,
      categoryId: args.categoryId,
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
  ): Promise<string | undefined> {
    if (!value) return undefined;
    if (McpService.UUID_RE.test(value)) return value;

    const matches = await this.categoriesService.findAll(userId, { search: value });
    const exact = matches.find((c: any) => c.name.toLowerCase() === value.toLowerCase());
    if (exact) return exact.id;

    const created = await this.categoriesService.create(userId, { name: value, type } as any);
    return created.id;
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

    const matches = await this.tagsService.search(userId, value);
    const exact = matches.find((t: any) => t.name.toLowerCase() === value.toLowerCase());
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

    const resolved = await Promise.all(tx.tags.map((name: string) => this.resolveTagId(userId, name)));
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
        await this.resolveTransactionCategories(userId, txRest);
        await this.resolveTransactionTags(userId, txRest);
        const duplicateId = await this.findDuplicateTransactionId(
          userId,
          txRest.accountId,
          txRest,
        );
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
    await this.resolveTransactionCategories(userId, rest);
    await this.resolveTransactionTags(userId, rest);
    const duplicateId = await this.findDuplicateTransactionId(userId, rest.accountId, rest);
    let transaction: any;
    if (duplicateId) {
      transaction = await this.mergeIntoExistingTransaction(userId, duplicateId, rest, attachment);
    } else {
      transaction = await this.transactionsService.create(userId, rest as any);
      if (rest.split) {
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
   * lookups: categories plus groups (with member ids), the latter ordered most-recently-used
   * first so "who paid" resolves to a sensible default without asking the user.
   */
  async contextList(userId: string) {
    const [categories, groups] = await Promise.all([
      this.categoriesService.findTree(userId),
      this.groupsService.findAllWithMembers(userId, { sortByRecent: true }),
    ]);
    return { categories, groups };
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
    if (tree) {
      return this.categoriesService.findTree(userId);
    }
    return this.categoriesService.findAll(userId, type ? { type } : {});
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

  /**
   * Decodes raw SVG markup or a base64 data URI (e.g. "data:image/jpeg;base64,...") into a
   * Multer-shaped file, so callers that only receive a JSON string over MCP can still reuse
   * the normal multipart-upload plumbing (StorageService, addAttachments, ...).
   */
  private decodeInlineImage(input: string, fieldName: string, baseName: string): Express.Multer.File {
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
        results.push(await this.budgetsService.create(userId, b as any));
      }
      await this.auditAction(userId, { count: results.length });
      return { created: results.length, budgets: results };
    }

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
    // ledger_group_members.user_id is a uuid column — an email goes in as a cast error and
    // surfaces as a raw Postgres message, so resolve it to a real user first.
    const invitee = await this.userRepository.findOne({ where: { email: data.email } });
    if (!invitee) {
      throw new HttpException(
        `No FMS user with email ${data.email}. They need an account before they can join a group.`,
        HttpStatus.BAD_REQUEST,
      );
    }

    const member = await this.groupsService.addMember(data.groupId, userId, {
      userId: invitee.id,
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
        result = await this.contextList(userId);
        break;
      case 'account_resolve':
        result = await this.accountResolve(userId, args || {});
        break;
      case 'account_update_balance':
        result = await this.accountUpdateBalance(userId, args as any);
        break;
      case 'transactions_list':
        result = await this.transactionsList(userId, args || {});
        break;
      case 'transaction_create':
        result = await this.transactionCreate(userId, args as any);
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
      case 'budgets_list':
        result = await this.budgetsList(userId, args || {});
        break;
      case 'budget_create':
        result = await this.budgetCreate(userId, args as any);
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

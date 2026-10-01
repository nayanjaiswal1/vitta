"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var McpService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.McpService = exports.TOOL_PERMISSIONS = exports.MCP_TOOLS = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const transactions_service_1 = require("../transactions/transactions.service");
const money_rules_1 = require("../transactions/money-rules");
const balance_effects_1 = require("../transactions/balance-effects");
const statement_format_1 = require("../statement-sync/statement-format");
const transaction_import_service_1 = require("../transactions/transaction-import.service");
const accounts_service_1 = require("../accounts/accounts.service");
const account_matching_service_1 = require("../accounts/account-matching.service");
const categories_service_1 = require("../categories/categories.service");
const tags_service_1 = require("../tags/tags.service");
const budgets_service_1 = require("../budgets/budgets.service");
const groups_service_1 = require("../groups/groups.service");
const analytics_service_1 = require("../analytics/analytics.service");
const audit_service_1 = require("../audit/audit.service");
const api_tokens_service_1 = require("../api-tokens/api-tokens.service");
const storage_service_1 = require("../../common/storage/storage.service");
const ai_dto_1 = require("../ai/dto/ai.dto");
const ai_service_1 = require("../ai/ai.service");
const job_monitor_service_1 = require("../job-monitor/job-monitor.service");
const typeorm_1 = require("@nestjs/typeorm");
const bull_1 = require("@nestjs/bull");
const typeorm_2 = require("typeorm");
const entities_1 = require("../../database/entities");
const entities_2 = require("../../database/entities");
const redact_1 = require("../../common/utils/redact");
const money = {
    type: 'number',
    description: "Positive; direction comes from `type`, not the sign. One exception: a refund or cashback on a purchase is type 'expense' with a NEGATIVE amount (in the purchase's category), so it reduces spending instead of counting as income.",
};
const transferToAccountId = {
    type: 'string',
    description: "Required when type is 'transfer': the account the money goes to (accountId is where it leaves); id or slug. Moving money between the user's own accounts — e.g. paying a credit card bill from a bank account — is ONE transfer, never an expense plus an income.",
};
const MAX_BULK_TRANSACTIONS = 200;
const MAX_BULK_BUDGETS = 50;
const MAX_PAGE_SIZE = 1000;
const isoDate = { type: 'string', description: 'ISO 8601 date' };
const balance = {
    type: 'number',
    description: 'An account balance; negative when money is owed (credit card, loan).',
};
function slugify(value) {
    return (value
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'item');
}
function toonEscape(value) {
    if (value === null || value === undefined)
        return '';
    const s = String(value);
    return /[,"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
function toToon(name, rows) {
    if (!rows || rows.length === 0)
        return `${name}[0]:`;
    const fields = Object.keys(rows[0]);
    const header = `${name}[${rows.length}]{${fields.join(',')}}:`;
    const body = rows.map((r) => '  ' + fields.map((f) => toonEscape(r[f])).join(','));
    return [header, ...body].join('\n');
}
exports.MCP_TOOLS = [
    {
        name: 'context_list',
        category: 'context',
        description: "One call for everything needed to fill in a transaction: your categories, your accounts, and your groups with full member lists (most recently used group first). Categories and accounts come back as compact TOON blocks (one header line + one line per row, e.g. `categories[3]{slug,type}:` then one `slug,type` row each) keyed by `slug`, not the internal id — pass that slug straight into transaction_create's categoryId/accountId, no id lookup needed. Call this before transaction_create instead of categories_list/account_resolve/groups_list.",
        scopes: [entities_1.ApiTokenScope.READ],
        inputSchema: { type: 'object', properties: {} },
    },
    {
        name: 'account_resolve',
        category: 'accounts',
        description: "For a single full account record (pass `id`), or to match/auto-create an account from parsed statement/email fields (bankName, accountNumberLast4, ifscCode, accountHolderName, branchName, keywords). Passing nothing lists all accounts as a compact TOON block (slug + last4), same shape as context_list's `accounts` — prefer context_list instead when you also need categories/groups in the same call.",
        scopes: [entities_1.ApiTokenScope.WRITE],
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
        description: 'Set an account’s balance. With `asOf` (e.g. a statement’s closing date) `amount` is the balance at the end of that day and every transaction dated after it is added on top — use this for a balance printed on a statement. Without `asOf` it overwrites the current balance.',
        scopes: [entities_1.ApiTokenScope.ADMIN],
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
        description: "Update an account's own fields (name, type, currency, institution, ...). For the cached balance, use account_update_balance instead.",
        scopes: [entities_1.ApiTokenScope.WRITE],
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
        description: "Archive an account (soft delete): it drops out of context_list/pickers and can no longer receive new transactions, but every transaction it already has stays fully intact for historical reports. Use account_restore to undo. This is what you want for essentially every 'delete this account' request — there is no hard-delete tool here on purpose, since permanently removing an account with transaction history would corrupt past reports.",
        scopes: [entities_1.ApiTokenScope.ADMIN],
        inputSchema: {
            type: 'object',
            required: ['id'],
            properties: { id: { type: 'string', description: 'Account id or slug (from context_list)' } },
        },
    },
    {
        name: 'account_restore',
        category: 'accounts',
        description: "Undo account_delete — the account becomes usable for new transactions again and reappears in context_list/pickers. Accepts the same id or slug (an archived account's slug isn't in context_list, since that only lists active ones — use the id from when it was archived, or ask the user).",
        scopes: [entities_1.ApiTokenScope.ADMIN],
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
        scopes: [entities_1.ApiTokenScope.READ],
        inputSchema: {
            type: 'object',
            properties: {
                accountId: { type: 'string', description: 'Account id or slug (from context_list)' },
                categoryId: {
                    type: 'string',
                    description: 'Category id or slug (from context_list). Must already exist — unlike transaction_create, an unmatched filter value is an error, not a new category.',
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
        description: "Create a transaction. Pass fields directly for a single transaction — use `lineItems` (each with amount, description, optional categoryId) to record one invoice as ONE transaction with categorized line items, not several transactions (never list items in notes). If `amount` (the charged total) is also given and the items don't add up to it, a \"Tax & other charges\" line is added or a discount is spread across the items. Or pass { transactions: [...] } to create many independent transactions in one call. Every `categoryId` (top-level and per line item) also accepts a plain category name — it is resolved against the user's categories or created if it doesn't exist yet, so you don't need categories_list/category_create first. Before inserting, each transaction is matched against existing ones on the same account (same date, amount, and a similar description) — a match is treated as the same real-world purchase: any fields it's missing (category, notes, lineItems, merchantName, aiDisplayName/aiIconKey) get filled in and any `attachment` gets attached, instead of creating a second row. The response for a matched one carries `duplicate: true` and `matchedTransactionId` — check for that rather than assuming a fresh id means a new row was made. Safe to retry with the same details after a failed call.",
        scopes: [entities_1.ApiTokenScope.WRITE],
        inputSchema: {
            type: 'object',
            properties: {
                accountId: {
                    type: 'string',
                    description: 'Required for a single transaction. Accepts an account id, or the `slug` shown by context_list — resolved automatically, no separate account_resolve lookup needed. Omit only when using `transactions` for a bulk create, where each item must carry its own accountId (also slug-or-id).',
                },
                categoryId: {
                    type: 'string',
                    description: 'Category id, or the `slug` shown by context_list, or a plain new name to create — resolved/created automatically.',
                },
                amount: money,
                description: { type: 'string' },
                date: isoDate,
                type: { type: 'string', enum: ['income', 'expense', 'transfer'] },
                transferToAccountId,
                refundOfTransactionId: {
                    type: 'string',
                    description: 'For a refund/cashback (type "expense", negative amount): id of the purchase it came back from, so that purchase shows its net price.',
                },
                notes: { type: 'string' },
                tags: {
                    type: 'array',
                    items: { type: 'string' },
                    description: "Tag names (or ids) — each is resolved against the user's tags or created if it doesn't exist yet, so you don't need a separate tag lookup first.",
                },
                merchantName: {
                    type: 'string',
                    description: 'Who was paid (or who paid), e.g. "Swiggy", "Sharma Medical". Optional — when omitted, a well-known brand in the description is used. Set it for local shops the app does not recognise; leave it out for transfers and payments to friends.',
                },
                aiDisplayName: {
                    type: 'string',
                    description: 'A clean, human-friendly name for this transaction (max 120 chars), distinct from the raw description — e.g. "Weekly groceries" instead of "DMART AUNDH PUNE#4471". Set this yourself when you have enough context; the app will not auto-generate one for transactions created via this tool.',
                },
                aiIconKey: {
                    type: 'string',
                    enum: ai_dto_1.AI_ICON_KEYS,
                    description: 'Best-matching icon key for aiDisplayName, from the enum list.',
                },
                idempotencyKey: {
                    type: 'string',
                    description: 'Optional stable key (e.g. hash of date+amount+description+accountId) — a repeat call with the same key is a no-op instead of a duplicate. Use this when re-sending a batch that might partially overlap a previous import.',
                },
                attachment: {
                    type: 'string',
                    description: 'Invoice/receipt image for this transaction, as a base64 data URI (e.g. "data:image/jpeg;base64,..." or "data:application/pdf;base64,..."). Stored and attached to the created transaction.',
                },
                lineItems: {
                    type: 'array',
                    description: 'Split this one transaction into categorized line items (e.g. invoice items)',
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
                    description: 'Provide this instead of the fields above to create many transactions at once',
                    items: { type: 'object' },
                },
                split: {
                    type: 'object',
                    description: 'Optional — attach this transaction to a group/person split at creation time instead of a separate call. Use context_list first to get groupId/slug and member ids. Provide exactly one of groupId or newGroup.',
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
                            description: 'Who paid: a memberId, userId, or "new:<index>" into newGroup.participants. Defaults to the caller.',
                        },
                        splitType: {
                            type: 'string',
                            enum: ['equal', 'exact', 'percentage', 'shares', 'itemized'],
                        },
                        splits: {
                            type: 'object',
                            description: 'Required for non-itemized splitType: participant reference -> amount owed',
                        },
                    },
                },
            },
        },
    },
    {
        name: 'transaction_update',
        category: 'transactions',
        description: 'Patch an existing transaction — only the fields you pass are changed, everything else is left alone. accountId/categoryId accept a slug or id (same as transaction_create); pass categoryId: null to clear the category, or tags: [] to clear all tags. version (if you have it from a prior read) is checked for optimistic concurrency — omit it to skip that check.',
        scopes: [entities_1.ApiTokenScope.WRITE],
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
                    description: 'For a refund/cashback (type "expense", negative amount): id of the purchase it came back from, so that purchase shows its net price.',
                },
                notes: { type: 'string' },
                location: { type: 'string' },
                currency: { type: 'string' },
                tags: {
                    type: 'array',
                    items: { type: 'string' },
                    description: 'Replaces the full tag set with these (names or ids, resolved/created as needed). Pass [] to clear all tags. Omit to leave tags untouched.',
                },
                merchantName: { type: 'string', description: 'Who was paid; "" clears it.' },
                aiDisplayName: { type: 'string' },
                aiIconKey: { type: 'string', enum: ai_dto_1.AI_ICON_KEYS },
                lineItems: {
                    type: 'array',
                    description: 'Replaces all line items (invoice items). The amount becomes their sum, or pass `amount` too and the items are fitted to it (tax/charges line or spread discount). Pass [] to clear. Use this, never notes, to itemize a transaction.',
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
        description: 'Update and/or delete many transactions in ONE call — use this instead of looping transaction_update/transaction_delete. Each entry in `updates` is { id, ...only the fields that change } with the same fields and slug/name resolution as transaction_update. `deleteIds` needs an admin-scoped token. Per-item failures are returned in `errors`; the other items still apply. For a transfer, from = accountId and to = transferToAccountId.\n' +
            money_rules_1.MONEY_RULES_TEXT,
        scopes: [entities_1.ApiTokenScope.WRITE],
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
        description: 'Delete a transaction and reverse its effect on the account balance (soft delete). Irreversible via this API.',
        scopes: [entities_1.ApiTokenScope.ADMIN],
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
        scopes: [entities_1.ApiTokenScope.READ],
        inputSchema: {
            type: 'object',
            required: ['startDate', 'endDate'],
            properties: { startDate: isoDate, endDate: isoDate },
        },
    },
    {
        name: 'statement_import',
        category: 'transactions',
        description: 'The one-call path for "add this expense/receipt/statement": pass { account: {...match fields, same shape as account_resolve}, transactions: [...] } and it resolves or creates the account, then inserts every transaction against it (each transaction can use `lineItems` with a category name, same as transaction_create). Works for a single transaction too — prefer this over account_resolve + transaction_create. Each transaction is matched against existing ones first (same account, date, amount, similar description); a match is updated in place — filled-in fields and attachment — instead of duplicated, and the response reports `created` vs `merged` counts.',
        scopes: [entities_1.ApiTokenScope.WRITE],
        inputSchema: {
            type: 'object',
            required: ['transactions'],
            properties: {
                account: {
                    type: 'object',
                    description: 'Same shape as account_resolve match fields, plus optional `closingBalance` (the balance printed on the statement; negative if owed on a card/loan) and `closingDate` (YYYY-MM-DD, defaults to the last transaction date). When given, the account balance is set to it on that day, with later transactions added on top.',
                },
                transactions: { type: 'array', items: { type: 'object' } },
            },
        },
    },
    {
        name: 'categories_list',
        category: 'categories',
        description: 'List categories (tree or flat).',
        scopes: [entities_1.ApiTokenScope.READ],
        inputSchema: {
            type: 'object',
            properties: { type: { type: 'string' }, tree: { type: 'boolean' } },
        },
    },
    {
        name: 'category_create',
        category: 'categories',
        description: 'Create a new category.',
        scopes: [entities_1.ApiTokenScope.WRITE],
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
                    description: 'Custom icon when no built-in icon key fits: raw SVG markup (e.g. "<svg ...>...</svg>") or a base64 data URI (e.g. "data:image/png;base64,..."). Stored and served back as iconUrl.',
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
        scopes: [entities_1.ApiTokenScope.WRITE],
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
                    description: 'Raw SVG markup or a base64 data URI — replaces the icon, stored and served back as iconUrl.',
                },
                color: { type: 'string' },
                parentId: { type: 'string', description: 'Category id or slug' },
            },
        },
    },
    {
        name: 'category_delete',
        category: 'categories',
        description: 'Deactivate a category (soft delete). Default (built-in) categories cannot be deleted. Irreversible via this API.',
        scopes: [entities_1.ApiTokenScope.ADMIN],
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
        description: "Analyze the caller's own categories (default/shared categories are never touched) for duplicate merges, parent/child tree fixes, and icon fixes, in one call. Pass apply:true to also execute the suggestions at/above minConfidence — this call blocks until that apply finishes, so no separate round trip or polling is needed.",
        scopes: [entities_1.ApiTokenScope.WRITE],
        inputSchema: {
            type: 'object',
            properties: {
                apply: {
                    type: 'boolean',
                    description: 'If true, also apply suggestions at/above minConfidence. Default false (analyze only).',
                },
                minConfidence: {
                    type: 'number',
                    description: 'Only used when apply:true. Suggestions below this confidence (0-1) are left unapplied. Default 0.85.',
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
        scopes: [entities_1.ApiTokenScope.READ],
        inputSchema: { type: 'object', properties: { active: { type: 'boolean' } } },
    },
    {
        name: 'budget_create',
        category: 'budgets',
        description: 'Create a budget. Pass fields directly for a single budget, or { budgets: [...] } to create many at once (e.g. a full monthly plan across rent/groceries/transport in one call) — each entry takes the same fields as a single call.',
        scopes: [entities_1.ApiTokenScope.WRITE],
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
                    description: 'Optional — auto-inferred from whichever *Id field you pass (categoryId→category, tagId→tag, accountId→account, groupId→group), or "overall" if none. Only set this to force "overall" explicitly.',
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
                    description: 'ISO 4217 code, e.g. "INR". Optional — inferred from accountId\'s account, then your profile currency, if omitted.',
                },
                startDate: isoDate,
                endDate: isoDate,
                alertThreshold: { type: 'number' },
                idempotencyKey: {
                    type: 'string',
                    description: 'Optional stable key (e.g. hash of name+period+type) — a repeat call with the same key returns the existing budget instead of creating a duplicate.',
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
        scopes: [entities_1.ApiTokenScope.READ],
        inputSchema: { type: 'object', required: ['id'], properties: { id: { type: 'string' } } },
    },
    {
        name: 'budget_update',
        category: 'budgets',
        description: "Patch an existing budget — only the fields you pass are changed. What it's scoped to (category/account/etc.) is fixed at creation and can't be changed here.",
        scopes: [entities_1.ApiTokenScope.WRITE],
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
        scopes: [entities_1.ApiTokenScope.WRITE],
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
        description: "List all groups. Each includes a `slug` other tools' groupId param accepts in place of the id.",
        scopes: [entities_1.ApiTokenScope.READ],
        inputSchema: { type: 'object', properties: {} },
    },
    {
        name: 'group_create',
        category: 'groups',
        description: 'Create a new group.',
        scopes: [entities_1.ApiTokenScope.WRITE],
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
        description: "Patch an existing group's own fields (name, description, icon, color) — only the fields you pass are changed.",
        scopes: [entities_1.ApiTokenScope.WRITE],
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
        description: 'Deactivate a group (soft delete) — requires admin access to the group. Irreversible via this API.',
        scopes: [entities_1.ApiTokenScope.ADMIN],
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
        scopes: [entities_1.ApiTokenScope.ADMIN],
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
        scopes: [entities_1.ApiTokenScope.WRITE],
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
        scopes: [entities_1.ApiTokenScope.ADMIN],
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
        scopes: [entities_1.ApiTokenScope.READ],
        inputSchema: {
            type: 'object',
            properties: { startDate: isoDate, endDate: isoDate },
        },
    },
    {
        name: 'analytics_financial_overview',
        category: 'analytics',
        description: 'Get complete financial overview.',
        scopes: [entities_1.ApiTokenScope.READ],
        inputSchema: { type: 'object', properties: { startDate: isoDate, endDate: isoDate } },
    },
    {
        name: 'analytics_monthly_trends',
        category: 'analytics',
        description: 'Get monthly income/expense trends.',
        scopes: [entities_1.ApiTokenScope.READ],
        inputSchema: { type: 'object', properties: { months: { type: 'number' } } },
    },
];
const TRANSACTION_PATCH_FIELDS = new Set(Object.keys(exports.MCP_TOOLS.find((t) => t.name === 'transaction_update').inputSchema.properties || {}).filter((key) => key !== 'id' && key !== 'tags'));
exports.TOOL_PERMISSIONS = Object.fromEntries(exports.MCP_TOOLS.map((t) => [t.name, t.scopes]));
let McpService = McpService_1 = class McpService {
    constructor(configService, transactionsService, transactionImportService, accountsService, accountMatchingService, categoriesService, tagsService, budgetsService, groupsService, analyticsService, auditService, apiTokensService, storageService, aiService, jobMonitorService, recalibrationQueue, userRepository) {
        this.configService = configService;
        this.transactionsService = transactionsService;
        this.transactionImportService = transactionImportService;
        this.accountsService = accountsService;
        this.accountMatchingService = accountMatchingService;
        this.categoriesService = categoriesService;
        this.tagsService = tagsService;
        this.budgetsService = budgetsService;
        this.groupsService = groupsService;
        this.analyticsService = analyticsService;
        this.auditService = auditService;
        this.apiTokensService = apiTokensService;
        this.storageService = storageService;
        this.aiService = aiService;
        this.jobMonitorService = jobMonitorService;
        this.recalibrationQueue = recalibrationQueue;
        this.userRepository = userRepository;
        this.logger = new common_1.Logger(McpService_1.name);
    }
    async validateApiKey(apiKey) {
        return this.apiTokensService.validateToken(apiKey);
    }
    async authenticate(authHeader, apiKeyHeader) {
        const raw = apiKeyHeader || (authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : undefined);
        if (!raw?.startsWith('fms_'))
            return null;
        const token = await this.validateApiKey(raw);
        if (!token)
            return null;
        return {
            user: {
                userId: token.userId,
                email: token.user?.email || 'agent@system',
                role: 'agent',
                subscriptionTier: token.user?.subscriptionTier || 'enterprise',
            },
            tokenId: token.id,
            permissions: token.scopes,
        };
    }
    hasPermission(token, requiredScopes) {
        return this.apiTokensService.hasScope(token, requiredScopes);
    }
    getToolRequiredScopes(toolName) {
        return exports.TOOL_PERMISSIONS[toolName] || [entities_1.ApiTokenScope.READ];
    }
    listToolsByCategory() {
        const byCategory = new Map();
        for (const tool of exports.MCP_TOOLS) {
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
                    requires: t.scopes.includes(entities_1.ApiTokenScope.ADMIN)
                        ? 'admin'
                        : t.scopes.includes(entities_1.ApiTokenScope.WRITE)
                            ? 'write'
                            : 'read',
                })),
            })),
        };
    }
    toSlimAccount(a, isAdmin) {
        const raw = a.accountNumberLast4;
        return {
            slug: slugify(a.name),
            last4: raw ? (isAdmin ? raw : `••••${raw.slice(-4)}`) : '',
        };
    }
    toSlimCategory(c) {
        return { slug: slugify(c.name), type: c.type ?? c.kind };
    }
    async accountsList(userId, session) {
        const isAdmin = session.permissions.includes(entities_1.ApiTokenScope.ADMIN);
        const { accounts } = await this.accountsService.findAll(userId, { limit: MAX_PAGE_SIZE });
        return toToon('accounts', accounts.map((a) => this.toSlimAccount(a, isAdmin)));
    }
    async accountGet(userId, id) {
        return this.accountsService.findOne(id, userId, { includeInactive: true });
    }
    async inferUserCurrency(userId) {
        const { accounts } = await this.accountsService.findAll(userId, { limit: 1000 });
        if (accounts.length === 0)
            return 'USD';
        const counts = new Map();
        for (const acc of accounts) {
            counts.set(acc.currency, (counts.get(acc.currency) || 0) + 1);
        }
        return [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0];
    }
    async accountMatchOrCreate(userId, data) {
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
            type: entities_1.AccountType.BANK,
            balance: data.balance ?? 0,
            currency: data.currency ?? (await this.inferUserCurrency(userId)),
            institution: data.bankName,
            accountNumber: last4,
            ifscCode: data.ifscCode,
            matchingKeywords: data.keywords,
        });
        await this.auditAction(userId, {
            accountId: account.id,
            name: account.name,
            autoCreated: true,
        });
        return { created: true, account, confidence: 0, matchReason: 'No existing account matched' };
    }
    async accountResolve(userId, args, session) {
        if (args?.id) {
            return this.accountGet(userId, args.id);
        }
        const hasMatchFields = McpService_1.ACCOUNT_MATCH_FIELDS.some((key) => args?.[key] !== undefined);
        if (hasMatchFields) {
            return this.accountMatchOrCreate(userId, args);
        }
        return this.accountsList(userId, session);
    }
    async statementImport(userId, data) {
        if ((data.transactions?.length || 0) > MAX_BULK_TRANSACTIONS) {
            throw new common_1.HttpException(`Too many transactions in one call (${data.transactions.length}, max ${MAX_BULK_TRANSACTIONS}). Split into multiple statement_import calls.`, common_1.HttpStatus.BAD_REQUEST);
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
            }
            else {
                results.push(await this.transactionsService.create(userId, {
                    ...tx,
                    accountId,
                }));
            }
        }
        const lastDay = (data.transactions || [])
            .map((tx) => (0, statement_format_1.parseDate)(tx.date))
            .filter((d) => !!d)
            .sort()
            .pop();
        const balanceDate = (0, statement_format_1.parseDate)(closingDate) ?? lastDay;
        const balanceSet = Number.isFinite(Number(closingBalance)) && closingBalance != null && balanceDate
            ? {
                date: balanceDate,
                amount: Number(closingBalance),
                changed: !!(await (0, balance_effects_1.setBalanceAsOf)(this.userRepository.manager, userId, accountResult.account.id, balanceDate, Number(closingBalance))),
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
    async accountUpdateBalance(userId, data) {
        if (data.asOf) {
            const day = (0, statement_format_1.parseDate)(data.asOf);
            if (!day)
                throw new common_1.HttpException('asOf must be a date (YYYY-MM-DD)', common_1.HttpStatus.BAD_REQUEST);
            const id = (await this.resolveAccountId(userId, data.id));
            const set = await (0, balance_effects_1.setBalanceAsOf)(this.userRepository.manager, userId, id, day, data.amount);
            await this.auditAction(userId, {
                accountId: id,
                asOf: day,
                balanceOnDay: data.amount,
                ...(set && { previousBalance: set.before, newBalance: set.after }),
                reason: data.reason,
            });
            return this.accountsService.findOne(id, userId);
        }
        const id = (await this.resolveAccountId(userId, data.id));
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
    async accountUpdate(userId, data) {
        const { id, ...rest } = data;
        const accountId = (await this.resolveAccountId(userId, id));
        const updated = await this.accountsService.update(accountId, userId, rest);
        await this.auditAction(userId, { accountId, name: rest.name });
        return updated;
    }
    async accountDelete(userId, id) {
        const accountId = (await this.resolveAccountId(userId, id));
        const archived = await this.accountsService.archive(accountId, userId);
        await this.auditAction(userId, { accountId, archived: true });
        return { deleted: true, id: accountId, account: archived };
    }
    async accountRestore(userId, id) {
        const accountId = (await this.resolveAccountId(userId, id, {
            includeArchived: true,
        }));
        const restored = await this.accountsService.restore(accountId, userId);
        await this.auditAction(userId, { accountId, restored: true });
        return restored;
    }
    async transactionsList(userId, args) {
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
    async resolveCategoryId(userId, value, type, options = {}) {
        if (!value)
            return undefined;
        if (McpService_1.UUID_RE.test(value))
            return value;
        const targetSlug = slugify(value);
        const matches = await this.categoriesService.findAll(userId, { search: value });
        const exact = matches.find((c) => slugify(c.name) === targetSlug);
        if (exact)
            return exact.id;
        if (options.createIfMissing === false) {
            throw new common_1.HttpException(`No category matching "${value}". Check context_list for existing category slugs.`, common_1.HttpStatus.BAD_REQUEST);
        }
        const kind = type === 'income' ? 'income' : 'expense';
        const created = await this.categoriesService.create(userId, { name: value, type: kind });
        return created.id;
    }
    async resolveAccountId(userId, value, opts = {}) {
        if (!value)
            return undefined;
        if (McpService_1.UUID_RE.test(value))
            return value;
        const targetSlug = slugify(value);
        const { accounts } = await this.accountsService.findAll(userId, {
            searchTerm: value,
            limit: MAX_PAGE_SIZE,
            includeArchived: opts.includeArchived,
        });
        const exact = accounts.find((a) => slugify(a.name) === targetSlug);
        if (exact)
            return exact.id;
        if (accounts.length === 1)
            return accounts[0].id;
        throw new common_1.HttpException(`No account matching "${value}". Check context_list for existing account slugs, or use account_resolve with bank/statement fields to create one.`, common_1.HttpStatus.BAD_REQUEST);
    }
    async resolveTransactionAccount(userId, tx) {
        if (tx.accountId) {
            tx.accountId = await this.resolveAccountId(userId, tx.accountId);
        }
        if (tx.transferToAccountId) {
            tx.transferToAccountId = await this.resolveAccountId(userId, tx.transferToAccountId);
        }
    }
    async resolveGroupId(userId, value) {
        if (!value)
            return undefined;
        if (McpService_1.UUID_RE.test(value))
            return value;
        const targetSlug = slugify(value);
        const groups = await this.groupsService.findAll(userId);
        const exact = groups.find((g) => slugify(g.name) === targetSlug);
        if (exact)
            return exact.id;
        throw new common_1.HttpException(`No group matching "${value}". Check context_list/groups_list for existing group slugs.`, common_1.HttpStatus.BAD_REQUEST);
    }
    async resolveTransactionCategories(userId, tx) {
        const type = tx.type || 'expense';
        tx.categoryId = await this.resolveCategoryId(userId, tx.categoryId, type);
        if (Array.isArray(tx.lineItems)) {
            for (const item of tx.lineItems) {
                item.categoryId = await this.resolveCategoryId(userId, item.categoryId, type);
            }
        }
    }
    async resolveTagId(userId, value) {
        if (!value)
            return undefined;
        if (McpService_1.UUID_RE.test(value))
            return value;
        const targetSlug = slugify(value);
        const matches = await this.tagsService.search(userId, value);
        const exact = matches.find((t) => slugify(t.name) === targetSlug);
        if (exact)
            return exact.id;
        const created = await this.tagsService.create(userId, { name: value });
        return created.id;
    }
    async resolveTransactionTags(userId, tx) {
        if (!Array.isArray(tx.tags) || tx.tags.length === 0)
            return;
        const resolved = await Promise.all(tx.tags.map((name) => this.resolveTagId(userId, name)));
        const existingIds = Array.isArray(tx.tagIds) ? tx.tagIds : [];
        tx.tagIds = [...new Set([...existingIds, ...resolved.filter(Boolean)])];
        delete tx.tags;
    }
    async findDuplicateTransactionId(userId, accountId, tx) {
        if (!accountId || !tx.date || tx.amount === undefined || tx.amount === null)
            return null;
        const check = await this.transactionImportService.checkDuplicate(userId, accountId, {
            date: tx.date,
            description: tx.description || '',
            amount: Number(tx.amount),
            type: tx.type === 'income' ? 'credit' : 'debit',
        });
        return check.isDuplicate ? (check.duplicateId ?? null) : null;
    }
    async mergeIntoExistingTransaction(userId, duplicateId, tx, attachment) {
        const existing = await this.transactionsService.findOne(duplicateId, userId);
        const patch = {};
        if (!existing.categoryId && tx.categoryId)
            patch.categoryId = tx.categoryId;
        if (!existing.notes && tx.notes)
            patch.notes = tx.notes;
        if (!existing.location && tx.location)
            patch.location = tx.location;
        if (!existing.aiDisplayName && tx.aiDisplayName)
            patch.aiDisplayName = tx.aiDisplayName;
        if (!existing.aiIconKey && tx.aiIconKey)
            patch.aiIconKey = tx.aiIconKey;
        if (!existing.merchantName && tx.merchantName)
            patch.merchantName = tx.merchantName;
        if (!existing.lineItems?.length && tx.lineItems?.length)
            patch.lineItems = tx.lineItems;
        if (Array.isArray(tx.tagIds) && tx.tagIds.length > 0) {
            const existingTagIds = (existing.tags || []).map((t) => t.id);
            const mergedTagIds = [...new Set([...existingTagIds, ...tx.tagIds])];
            if (mergedTagIds.length !== existingTagIds.length)
                patch.tagIds = mergedTagIds;
        }
        let updated = existing;
        if (Object.keys(patch).length > 0) {
            updated = await this.transactionsService.update(duplicateId, userId, patch);
        }
        if (attachment) {
            updated = await this.attachInlineImage(userId, duplicateId, attachment, 'invoice');
        }
        return { ...updated, duplicate: true, matchedTransactionId: duplicateId };
    }
    async transactionCreate(userId, data) {
        if (Array.isArray(data.transactions)) {
            if (data.transactions.length > MAX_BULK_TRANSACTIONS) {
                throw new common_1.HttpException(`Too many transactions in one call (${data.transactions.length}, max ${MAX_BULK_TRANSACTIONS}). Split into multiple calls.`, common_1.HttpStatus.BAD_REQUEST);
            }
            const results = [];
            for (const tx of data.transactions) {
                const { attachment, ...txRest } = tx;
                await this.resolveTransactionAccount(userId, txRest);
                await this.resolveTransactionCategories(userId, txRest);
                await this.resolveTransactionTags(userId, txRest);
                const duplicateId = await this.findDuplicateTransactionId(userId, txRest.accountId, txRest);
                let created;
                if (duplicateId) {
                    created = await this.mergeIntoExistingTransaction(userId, duplicateId, txRest, attachment);
                }
                else {
                    created = await this.transactionsService.create(userId, txRest);
                    if (txRest.split) {
                        await this.resolveSplitGroupId(userId, txRest.split);
                        await this.groupsService.splitTransaction(userId, created.id, txRest.split);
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
        let transaction;
        if (duplicateId) {
            transaction = await this.mergeIntoExistingTransaction(userId, duplicateId, rest, attachment);
        }
        else {
            transaction = await this.transactionsService.create(userId, rest);
            if (rest.split) {
                await this.resolveSplitGroupId(userId, rest.split);
                await this.groupsService.splitTransaction(userId, transaction.id, rest.split);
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
    async transactionUpdate(userId, data) {
        const { id, patch } = await this.prepareTransactionPatch(userId, data);
        const updated = await this.transactionsService.update(id, userId, patch);
        await this.auditAction(userId, { transactionId: id, ...patch });
        return updated;
    }
    async prepareTransactionPatch(userId, data) {
        const { id, tags, ...raw } = data;
        const rest = Object.fromEntries(Object.entries(raw).filter(([key]) => TRANSACTION_PATCH_FIELDS.has(key)));
        if (rest.accountId !== undefined) {
            rest.accountId = await this.resolveAccountId(userId, rest.accountId);
        }
        if (rest.transferToAccountId) {
            rest.transferToAccountId = await this.resolveAccountId(userId, rest.transferToAccountId);
        }
        if (rest.categoryId !== undefined && rest.categoryId !== null) {
            rest.categoryId = await this.resolveCategoryId(userId, rest.categoryId, rest.type || 'expense');
        }
        if (Array.isArray(rest.lineItems)) {
            for (const item of rest.lineItems) {
                item.categoryId = await this.resolveCategoryId(userId, item.categoryId, rest.type || 'expense');
            }
        }
        if (tags !== undefined) {
            if (Array.isArray(tags) && tags.length > 0) {
                rest.tags = tags;
                await this.resolveTransactionTags(userId, rest);
            }
            else {
                rest.tagIds = [];
            }
        }
        return { id: id, patch: rest };
    }
    async transactionsBulkApply(userId, args, session) {
        const updates = Array.isArray(args.updates) ? args.updates : [];
        const deleteIds = Array.isArray(args.deleteIds) ? args.deleteIds : [];
        if (updates.length + deleteIds.length === 0) {
            throw new common_1.HttpException('Provide updates and/or deleteIds', common_1.HttpStatus.BAD_REQUEST);
        }
        if (updates.length > MAX_BULK_TRANSACTIONS || deleteIds.length > MAX_BULK_TRANSACTIONS) {
            throw new common_1.HttpException(`Too many items (max ${MAX_BULK_TRANSACTIONS} updates and ${MAX_BULK_TRANSACTIONS} deletes per call). Split into multiple calls.`, common_1.HttpStatus.BAD_REQUEST);
        }
        if (deleteIds.length > 0 && !session.permissions.includes(entities_1.ApiTokenScope.ADMIN)) {
            throw new common_1.HttpException('deleteIds requires an admin-scoped token', common_1.HttpStatus.FORBIDDEN);
        }
        const prepared = [];
        const resolveErrors = [];
        for (const update of updates) {
            try {
                const { id, patch } = await this.prepareTransactionPatch(userId, update);
                prepared.push({ id, ...patch });
            }
            catch (error) {
                resolveErrors.push({ id: update.id, error: error.message });
            }
        }
        const result = await this.transactionsService.bulkApply(userId, {
            updates: prepared,
            deleteIds,
        });
        await this.auditAction(userId, {
            updatedCount: result.updatedCount,
            deletedCount: result.deletedCount,
        });
        const errors = [...resolveErrors, ...(result.errors || [])];
        return { ...result, errors: errors.length > 0 ? errors : undefined };
    }
    async transactionDelete(userId, id) {
        const deleted = await this.transactionsService.remove(id, userId);
        await this.auditAction(userId, { transactionId: id, deleted: true });
        return { deleted: true, id, transaction: deleted };
    }
    async resolveSplitGroupId(userId, split) {
        if (split.groupId) {
            split.groupId = await this.resolveGroupId(userId, split.groupId);
        }
    }
    async attachInlineImage(userId, transactionId, image, baseName) {
        const file = this.decodeInlineImage(image, 'attachment', baseName);
        return this.transactionsService.addAttachments(transactionId, userId, [file]);
    }
    async contextList(userId, session) {
        const isAdmin = session.permissions.includes(entities_1.ApiTokenScope.ADMIN);
        const [categories, accountsResult, groups] = await Promise.all([
            this.categoriesService.findTree(userId),
            this.accountsService.findAll(userId, { limit: MAX_PAGE_SIZE }),
            this.groupsService.findAllWithMembers(userId, { sortByRecent: true }),
        ]);
        return {
            categories: toToon('categories', categories.map((c) => this.toSlimCategory(c))),
            accounts: toToon('accounts', accountsResult.accounts.map((a) => this.toSlimAccount(a, isAdmin))),
            groups: groups.map((g) => ({ ...g, slug: slugify(g.name) })),
        };
    }
    async transactionGetStats(userId, data) {
        return this.transactionsService.getStats(userId, new Date(data.startDate), new Date(data.endDate));
    }
    async categoriesList(userId, args) {
        const { type, tree = true } = args;
        const categories = tree
            ? await this.categoriesService.findTree(userId)
            : await this.categoriesService.findAll(userId, type ? { type } : {});
        return categories.map((c) => ({ ...c, slug: slugify(c.name) }));
    }
    async categoryCreate(userId, data) {
        const { iconImage, ...rest } = data;
        if (iconImage) {
            rest.iconUrl = await this.uploadCategoryIcon(iconImage);
        }
        const category = await this.categoriesService.create(userId, rest);
        await this.auditAction(userId, { categoryId: category.id, name: data.name, type: data.type });
        return category;
    }
    async categoryUpdate(userId, data) {
        const { id, iconImage, ...rest } = data;
        const categoryId = (await this.resolveCategoryId(userId, id, rest.type || 'expense', {
            createIfMissing: false,
        }));
        if (iconImage) {
            rest.iconUrl = await this.uploadCategoryIcon(iconImage);
        }
        if (rest.parentId) {
            rest.parentId = await this.resolveCategoryId(userId, rest.parentId, rest.type || 'expense', {
                createIfMissing: false,
            });
        }
        const updated = await this.categoriesService.update(categoryId, userId, rest);
        await this.auditAction(userId, { categoryId, name: rest.name });
        return updated;
    }
    async categoryDelete(userId, id) {
        const categoryId = (await this.resolveCategoryId(userId, id, 'expense', {
            createIfMissing: false,
        }));
        const deleted = await this.categoriesService.remove(categoryId, userId);
        await this.auditAction(userId, { categoryId, deleted: true });
        return { deleted: true, id: categoryId, category: deleted };
    }
    async categoryRecalibrate(userId, args) {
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
        const actions = [
            ...filtered.merges
                .filter((m) => m.confidence >= minConfidence)
                .map((m) => ({ type: 'merge', ...m })),
            ...filtered.reparents
                .filter((r) => r.confidence >= minConfidence)
                .map((r) => ({ type: 'reparent', ...r })),
            ...filtered.iconFixes
                .filter((f) => f.confidence >= minConfidence)
                .map((f) => ({ type: 'iconFix', ...f })),
        ];
        if (actions.length === 0) {
            return { analysis: filtered, applied: { applied: [], skipped: [] } };
        }
        const monitorJob = await this.jobMonitorService.createJob(entities_1.JobKind.CATEGORY_RECALIBRATION, userId, { actionCount: actions.length, source: 'mcp' });
        const job = await this.recalibrationQueue.add('apply-recalibration', { userId, actions }, { jobId: monitorJob.id });
        const result = await job.finished();
        await this.auditAction(userId, {
            tool: 'category_recalibrate',
            appliedCount: result.applied.length,
            skippedCount: result.skipped.length,
        });
        return { analysis: filtered, applied: result };
    }
    decodeInlineImage(input, fieldName, baseName) {
        const trimmed = input.trim();
        let buffer;
        let mimetype;
        let extension;
        const dataUriMatch = trimmed.match(/^data:([^;,]+)(;base64)?,(.*)$/s);
        if (dataUriMatch) {
            const [, mime, isBase64, payload] = dataUriMatch;
            mimetype = mime;
            buffer = isBase64
                ? Buffer.from(payload, 'base64')
                : Buffer.from(decodeURIComponent(payload), 'utf-8');
            extension = mimetype === 'image/svg+xml' ? 'svg' : mimetype.split('/')[1] || 'bin';
        }
        else if (/^<\?xml|^<svg/i.test(trimmed)) {
            mimetype = 'image/svg+xml';
            buffer = Buffer.from(trimmed, 'utf-8');
            extension = 'svg';
        }
        else {
            throw new common_1.HttpException(`${fieldName} must be raw SVG markup or a base64 data URI`, common_1.HttpStatus.BAD_REQUEST);
        }
        return {
            buffer,
            originalname: `${baseName}.${extension}`,
            mimetype,
            size: buffer.length,
        };
    }
    async uploadCategoryIcon(iconImage) {
        const file = this.decodeInlineImage(iconImage, 'iconImage', 'icon');
        const stored = await this.storageService.storeUploadedFile(file, { folder: 'category-icons' });
        return stored.url;
    }
    async budgetsList(userId, args) {
        if (args.active) {
            return this.budgetsService.findActive(userId);
        }
        return this.budgetsService.findAll(userId);
    }
    async budgetCreate(userId, data) {
        if (Array.isArray(data.budgets)) {
            if (data.budgets.length > MAX_BULK_BUDGETS) {
                throw new common_1.HttpException(`Too many budgets in one call (${data.budgets.length}, max ${MAX_BULK_BUDGETS}). Split into multiple calls.`, common_1.HttpStatus.BAD_REQUEST);
            }
            const results = [];
            for (const b of data.budgets) {
                await this.resolveBudgetRefs(userId, b);
                results.push(await this.budgetsService.create(userId, b));
            }
            await this.auditAction(userId, { count: results.length });
            return { created: results.length, budgets: results };
        }
        await this.resolveBudgetRefs(userId, data);
        const budget = await this.budgetsService.create(userId, data);
        await this.auditAction(userId, { budgetId: budget.id, name: data.name, amount: data.amount });
        return budget;
    }
    async budgetGetSpent(userId, id) {
        return this.budgetsService.findOne(id, userId);
    }
    async budgetUpdate(userId, data) {
        const { id, ...rest } = data;
        const updated = await this.budgetsService.update(id, userId, rest);
        await this.auditAction(userId, { budgetId: id, name: rest.name });
        return updated;
    }
    async budgetDelete(userId, id) {
        const deleted = await this.budgetsService.remove(id, userId);
        await this.auditAction(userId, { budgetId: id, deleted: true });
        return { deleted: true, id, budget: deleted };
    }
    async resolveBudgetRefs(userId, b) {
        if (b.categoryId)
            b.categoryId = await this.resolveCategoryId(userId, b.categoryId, 'expense');
        if (b.accountId)
            b.accountId = await this.resolveAccountId(userId, b.accountId);
        if (b.groupId)
            b.groupId = await this.resolveGroupId(userId, b.groupId);
        if (b.tagId)
            b.tagId = await this.resolveTagId(userId, b.tagId);
    }
    async groupsList(userId) {
        const groups = await this.groupsService.findAll(userId);
        return groups.map((g) => ({ ...g, slug: slugify(g.name) }));
    }
    async groupCreate(userId, data) {
        const group = await this.groupsService.create(userId, data);
        await this.auditAction(userId, { groupId: group.id, name: data.name });
        return group;
    }
    async groupUpdate(userId, data) {
        const { id, ...rest } = data;
        const groupId = (await this.resolveGroupId(userId, id));
        const updated = await this.groupsService.update(groupId, userId, rest);
        await this.auditAction(userId, { groupId, name: rest.name });
        return updated;
    }
    async groupDelete(userId, id) {
        const groupId = (await this.resolveGroupId(userId, id));
        const deleted = await this.groupsService.remove(groupId, userId);
        await this.auditAction(userId, { groupId, deleted: true });
        return { deleted: true, id: groupId, group: deleted };
    }
    async groupAddMember(userId, data) {
        const groupId = (await this.resolveGroupId(userId, data.groupId));
        const invitee = await this.userRepository.findOne({ where: { email: data.email } });
        if (!invitee) {
            throw new common_1.HttpException(`No FMS user with email ${data.email}. They need an account before they can join a group.`, common_1.HttpStatus.BAD_REQUEST);
        }
        const member = await this.groupsService.addMember(groupId, userId, {
            userId: invitee.id,
            role: data.role,
        });
        await this.auditAction(userId, { groupId, email: data.email, role: data.role });
        return member;
    }
    async groupCreateExpense(userId, data) {
        const groupId = (await this.resolveGroupId(userId, data.groupId));
        const expense = await this.groupsService.addTransaction(groupId, userId, {
            ...data,
            groupId,
        });
        await this.auditAction(userId, {
            groupId,
            amount: data.amount,
            description: data.description,
        });
        return expense;
    }
    async groupSettleUp(userId, data) {
        const groupId = (await this.resolveGroupId(userId, data.groupId));
        const settlement = await this.groupsService.settleUp(groupId, userId, {
            fromUserId: data.fromUserId,
            toUserId: data.toUserId,
            amount: data.amount,
        });
        await this.auditAction(userId, {
            groupId,
            fromUserId: data.fromUserId,
            toUserId: data.toUserId,
            amount: data.amount,
        });
        return settlement;
    }
    async analyticsSummary(userId, data) {
        return this.analyticsService.getAnalyticsSummary(userId, {
            startDate: data.startDate,
            endDate: data.endDate,
        });
    }
    async analyticsFinancialOverview(userId, data) {
        return this.analyticsService.getFinancialOverview(userId, {
            startDate: data?.startDate,
            endDate: data?.endDate,
        });
    }
    async analyticsMonthlyTrends(userId, data) {
        return this.analyticsService.getMonthlyTrends(userId, data?.months || 6);
    }
    async callToolSafely(tool, args, session) {
        try {
            return await this.callTool(tool, args, session);
        }
        catch (error) {
            if (error instanceof common_1.HttpException)
                throw error;
            this.logger.error(`MCP tool ${tool} failed for user ${session.user.userId}`, error instanceof Error ? error.stack : String(error));
            throw new common_1.HttpException('Tool execution failed', common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    async callTool(tool, args, session) {
        const userId = session.user.userId;
        let result;
        switch (tool) {
            case 'context_list':
                result = await this.contextList(userId, session);
                break;
            case 'account_resolve':
                result = await this.accountResolve(userId, args || {}, session);
                break;
            case 'account_update_balance':
                result = await this.accountUpdateBalance(userId, args);
                break;
            case 'account_update':
                result = await this.accountUpdate(userId, args);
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
                result = await this.transactionCreate(userId, args);
                break;
            case 'transaction_update':
                result = await this.transactionUpdate(userId, args);
                break;
            case 'transaction_delete':
                result = await this.transactionDelete(userId, args.id);
                break;
            case 'transactions_bulk_apply':
                result = await this.transactionsBulkApply(userId, args || {}, session);
                break;
            case 'transaction_get_stats':
                result = await this.transactionGetStats(userId, args);
                break;
            case 'statement_import':
                result = await this.statementImport(userId, args);
                break;
            case 'categories_list':
                result = await this.categoriesList(userId, args || {});
                break;
            case 'category_create':
                result = await this.categoryCreate(userId, args);
                break;
            case 'category_update':
                result = await this.categoryUpdate(userId, args);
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
                result = await this.budgetCreate(userId, args);
                break;
            case 'budget_update':
                result = await this.budgetUpdate(userId, args);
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
                result = await this.groupCreate(userId, args);
                break;
            case 'group_update':
                result = await this.groupUpdate(userId, args);
                break;
            case 'group_delete':
                result = await this.groupDelete(userId, args.id);
                break;
            case 'group_add_member':
                result = await this.groupAddMember(userId, args);
                break;
            case 'group_create_expense':
                result = await this.groupCreateExpense(userId, args);
                break;
            case 'group_settle_up':
                result = await this.groupSettleUp(userId, args);
                break;
            case 'analytics_summary':
                result = await this.analyticsSummary(userId, args);
                break;
            case 'analytics_financial_overview':
                result = await this.analyticsFinancialOverview(userId, args);
                break;
            case 'analytics_monthly_trends':
                result = await this.analyticsMonthlyTrends(userId, args);
                break;
            default:
                throw new common_1.HttpException(`Unknown tool: ${tool}`, common_1.HttpStatus.BAD_REQUEST);
        }
        const maskBalances = this.configService.get('MCP_MASK_BALANCES', 'true') !== 'false';
        return (0, redact_1.redactMcpResult)(result, session.permissions, maskBalances);
    }
    async auditAction(userId, details) {
        try {
            await this.auditService.log({
                userId,
                action: entities_2.AuditAction.MCP_TOOL_CALLED,
                entityType: 'mcp_agent',
                metadata: details,
            });
        }
        catch (error) {
            this.logger.warn('Failed to audit MCP action', error);
        }
    }
};
exports.McpService = McpService;
McpService.ACCOUNT_MATCH_FIELDS = [
    'accountNumberLast4',
    'bankName',
    'accountHolderName',
    'ifscCode',
    'branchName',
    'keywords',
];
McpService.UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
exports.McpService = McpService = McpService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(15, (0, bull_1.InjectQueue)('category-recalibration')),
    __param(16, (0, typeorm_1.InjectRepository)(entities_1.User)),
    __metadata("design:paramtypes", [config_1.ConfigService,
        transactions_service_1.TransactionsService,
        transaction_import_service_1.TransactionImportService,
        accounts_service_1.AccountsService,
        account_matching_service_1.AccountMatchingService,
        categories_service_1.CategoriesService,
        tags_service_1.TagsService,
        budgets_service_1.BudgetsService,
        groups_service_1.GroupsService,
        analytics_service_1.AnalyticsService,
        audit_service_1.AuditService,
        api_tokens_service_1.ApiTokensService,
        storage_service_1.StorageService,
        ai_service_1.AiService,
        job_monitor_service_1.JobMonitorService, Object, typeorm_2.Repository])
], McpService);

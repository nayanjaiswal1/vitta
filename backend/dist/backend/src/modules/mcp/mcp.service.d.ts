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
import { AiService } from '@modules/ai/ai.service';
import { JobMonitorService } from '@modules/job-monitor/job-monitor.service';
import { CategoryRecalibrationJobData } from '@modules/categories/category-recalibration.processor';
import { Repository } from 'typeorm';
import { Queue } from 'bull';
import { ApiToken, ApiTokenScope, User } from '@database/entities';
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
export interface McpToolDef {
    name: string;
    category: string;
    description: string;
    scopes: ApiTokenScope[];
    inputSchema: Record<string, any>;
}
export declare const MCP_TOOLS: McpToolDef[];
export declare const TOOL_PERMISSIONS: Record<string, ApiTokenScope[]>;
export declare class McpService {
    private readonly configService;
    private readonly transactionsService;
    private readonly transactionImportService;
    private readonly accountsService;
    private readonly accountMatchingService;
    private readonly categoriesService;
    private readonly tagsService;
    private readonly budgetsService;
    private readonly groupsService;
    private readonly analyticsService;
    private readonly auditService;
    private readonly apiTokensService;
    private readonly storageService;
    private readonly aiService;
    private readonly jobMonitorService;
    private readonly recalibrationQueue;
    private readonly userRepository;
    private readonly logger;
    constructor(configService: ConfigService, transactionsService: TransactionsService, transactionImportService: TransactionImportService, accountsService: AccountsService, accountMatchingService: AccountMatchingService, categoriesService: CategoriesService, tagsService: TagsService, budgetsService: BudgetsService, groupsService: GroupsService, analyticsService: AnalyticsService, auditService: AuditService, apiTokensService: ApiTokensService, storageService: StorageService, aiService: AiService, jobMonitorService: JobMonitorService, recalibrationQueue: Queue<CategoryRecalibrationJobData>, userRepository: Repository<User>);
    validateApiKey(apiKey: string): Promise<ApiToken | null>;
    authenticate(authHeader?: string, apiKeyHeader?: string): Promise<McpSession | null>;
    hasPermission(token: ApiToken, requiredScopes: ApiTokenScope[]): boolean;
    getToolRequiredScopes(toolName: string): ApiTokenScope[];
    listToolsByCategory(): {
        tools: {
            category: string;
            tools: {
                name: string;
                description: string;
                requires: string;
            }[];
        }[];
    };
    private toSlimAccount;
    private toSlimCategory;
    accountsList(userId: string, session: McpSession): Promise<string>;
    accountGet(userId: string, id: string): Promise<import("@database/entities").Account & {
        statementPassword: string | null;
    }>;
    private inferUserCurrency;
    accountMatchOrCreate(userId: string, data: {
        accountNumberLast4?: string;
        bankName?: string;
        accountHolderName?: string;
        ifscCode?: string;
        branchName?: string;
        keywords?: string[];
        balance?: number;
        currency?: string;
    }): Promise<{
        created: boolean;
        account: import("@database/entities").Account & {
            statementPassword: string | null;
        };
        confidence: number;
        matchReason: string;
    }>;
    private static readonly ACCOUNT_MATCH_FIELDS;
    accountResolve(userId: string, args: Record<string, any>, session: McpSession): Promise<string | (import("@database/entities").Account & {
        statementPassword: string | null;
    }) | {
        created: boolean;
        account: import("@database/entities").Account & {
            statementPassword: string | null;
        };
        confidence: number;
        matchReason: string;
    }>;
    statementImport(userId: string, data: {
        account?: Parameters<McpService['accountMatchOrCreate']>[1];
        transactions: Record<string, any>[];
    }): Promise<{
        account: import("@database/entities").Account & {
            statementPassword: string | null;
        };
        accountCreated: boolean;
        accountConfidence: number;
        created: number;
        merged: number;
        transactions: any[];
    }>;
    accountUpdateBalance(userId: string, data: {
        id: string;
        amount: number;
        reason?: string;
    }): Promise<import("@database/entities").Account & {
        statementPassword: string | null;
    }>;
    accountUpdate(userId: string, data: Record<string, any>): Promise<import("@database/entities").Account>;
    accountDelete(userId: string, id: string): Promise<{
        deleted: boolean;
        id: string;
        account: import("@database/entities").Account;
    }>;
    accountRestore(userId: string, id: string): Promise<import("@database/entities").Account>;
    transactionsList(userId: string, args: Record<string, any>): Promise<{
        direction: import("@database/entities").TransactionType;
        scope: import("../transactions/dto/transaction.dto").TransactionScope;
        status: import("../transactions/dto/transaction.dto").TransactionStatus;
        reviewRequired: boolean;
        reviewNotes: string;
        ownerUserId: string;
        merchantName: unknown;
        paidBy: {
            kind: "participant";
            id: string;
            name: string;
            userId: string;
            participants: {
                memberId: string;
                name: string;
                userId: string;
                shareAmount: number;
            }[];
            iconKey?: undefined;
        } | {
            kind: "account";
            id: string;
            name: string;
            iconKey: string;
            userId?: undefined;
            participants?: undefined;
        };
        documentSummary: import("@database/entities").DocumentProcessingResponse | Record<string, any>;
        collaboration: {
            contextType: "family" | "group" | "shared" | "lend" | "borrow" | import("../transactions/dto/transaction.dto").TransactionScope.SHARED | import("../transactions/dto/transaction.dto").TransactionScope.GROUP | import("../transactions/dto/transaction.dto").TransactionScope.FAMILY | import("../transactions/dto/transaction.dto").TransactionScope.LEND | import("../transactions/dto/transaction.dto").TransactionScope.BORROW;
            contextId: string;
            payerParticipantId: string;
            splitMethod: "equal" | "exact" | "percentage" | "shares";
            participants: {
                isPayer: boolean;
                paidAmount: number;
                owedAmount: number;
                netBalance: number;
                id: string;
                kind: "user" | "contact" | "ad_hoc";
                userId: string;
                contactId: string;
                displayName: string;
                isOwner: boolean;
                shareValue: number;
                protectedFields: string[];
            }[];
            totals: {
                paid: number;
                owed: number;
                outstanding: number;
            };
            balanceSummary: {
                participants: {
                    participantId: string;
                    displayName: string;
                    paidAmount: number;
                    owedAmount: number;
                    netBalance: number;
                    outstandingBalance: number;
                    payable: number;
                    receivable: number;
                }[];
                totalOutstanding: number;
                totalReceivable: number;
                totalPayable: number;
                settlementCount: number;
                isSettled: boolean;
            };
            settlementRecords: {
                id: string;
                fromParticipantId: string;
                toParticipantId: string;
                amount: number;
                currency: string;
                note: string;
                recordedByUserId: string;
                recordedAt: string;
            }[];
            settlementSuggestions: {
                fromParticipantId: string;
                toParticipantId: string;
                amount: number;
                currency?: string | null;
            }[];
        };
        tags: {
            id: string;
            name?: string;
        }[];
        attachments: any[];
        attachmentCount: number;
        activity: {
            id: string;
            action: AuditAction;
            actorUserId: string;
            description: any;
            createdAt: string;
            changes: {
                oldValues: Record<string, unknown>;
                newValues: Record<string, unknown>;
            };
        }[];
        userId: string;
        user: User;
        accountId: string;
        account: import("@database/entities").Account;
        categoryId: string | null;
        category: import("@database/entities").Category | null;
        description: string;
        amount: number;
        type: import("@database/entities").TransactionType;
        date: Date;
        currency: string;
        sourceKind: import("@database/entities").TransactionSource;
        sourceRef: string | null;
        notes: string | null;
        location: string | null;
        referenceNumber: string | null;
        aiDisplayName: string | null;
        aiIconKey: string | null;
        transferToAccountId: string | null;
        transferToAccount: import("@database/entities").Account | null;
        transferPairId: string | null;
        transferPair: import("@database/entities").Transaction | null;
        mergedIntoId: string | null;
        mergedInto: import("@database/entities").Transaction | null;
        mergedAt: Date | null;
        duplicateExclusionIds: string[];
        documentRequestId: string | null;
        documentRequest: import("@database/entities").DocumentProcessingRequest | null;
        recurrenceRuleId: string | null;
        recurrenceRule: import("@database/entities").RecurrenceRule | null;
        ledgerEntryId: string | null;
        ledgerEntry: import("@database/entities").LedgerEntry | null;
        metadata: Record<string, unknown> | null;
        createdByUserId: string;
        createdByUser: User;
        updatedByUserId: string | null;
        updatedByUser: User | null;
        lineItems: import("@database/entities").TransactionLineItem[];
        tagLinks: import("@database/entities").TransactionTag[];
        version: number;
        deletedAt: Date | null;
        id: string;
        createdAt: Date;
        updatedAt: Date;
    }[]>;
    private static readonly UUID_RE;
    private resolveCategoryId;
    private resolveAccountId;
    private resolveTransactionAccount;
    private resolveGroupId;
    private resolveTransactionCategories;
    private resolveTagId;
    private resolveTransactionTags;
    private findDuplicateTransactionId;
    private mergeIntoExistingTransaction;
    transactionCreate(userId: string, data: Record<string, any> & {
        transactions?: Record<string, any>[];
    }): Promise<any>;
    transactionUpdate(userId: string, data: Record<string, any>): Promise<import("@database/entities").Transaction>;
    transactionDelete(userId: string, id: string): Promise<{
        deleted: boolean;
        id: string;
        transaction: {
            direction: import("@database/entities").TransactionType;
            scope: import("../transactions/dto/transaction.dto").TransactionScope;
            status: import("../transactions/dto/transaction.dto").TransactionStatus;
            reviewRequired: boolean;
            reviewNotes: string;
            ownerUserId: string;
            merchantName: unknown;
            paidBy: {
                kind: "participant";
                id: string;
                name: string;
                userId: string;
                participants: {
                    memberId: string;
                    name: string;
                    userId: string;
                    shareAmount: number;
                }[];
                iconKey?: undefined;
            } | {
                kind: "account";
                id: string;
                name: string;
                iconKey: string;
                userId?: undefined;
                participants?: undefined;
            };
            documentSummary: Record<string, unknown>;
            collaboration: {
                contextType: "family" | "group" | "shared" | "lend" | "borrow" | import("../transactions/dto/transaction.dto").TransactionScope.SHARED | import("../transactions/dto/transaction.dto").TransactionScope.GROUP | import("../transactions/dto/transaction.dto").TransactionScope.FAMILY | import("../transactions/dto/transaction.dto").TransactionScope.LEND | import("../transactions/dto/transaction.dto").TransactionScope.BORROW;
                contextId: string;
                payerParticipantId: string;
                splitMethod: "equal" | "exact" | "percentage" | "shares";
                participants: {
                    isPayer: boolean;
                    paidAmount: number;
                    owedAmount: number;
                    netBalance: number;
                    id: string;
                    kind: "user" | "contact" | "ad_hoc";
                    userId: string;
                    contactId: string;
                    displayName: string;
                    isOwner: boolean;
                    shareValue: number;
                    protectedFields: string[];
                }[];
                totals: {
                    paid: number;
                    owed: number;
                    outstanding: number;
                };
                balanceSummary: {
                    participants: {
                        participantId: string;
                        displayName: string;
                        paidAmount: number;
                        owedAmount: number;
                        netBalance: number;
                        outstandingBalance: number;
                        payable: number;
                        receivable: number;
                    }[];
                    totalOutstanding: number;
                    totalReceivable: number;
                    totalPayable: number;
                    settlementCount: number;
                    isSettled: boolean;
                };
                settlementRecords: {
                    id: string;
                    fromParticipantId: string;
                    toParticipantId: string;
                    amount: number;
                    currency: string;
                    note: string;
                    recordedByUserId: string;
                    recordedAt: string;
                }[];
                settlementSuggestions: {
                    fromParticipantId: string;
                    toParticipantId: string;
                    amount: number;
                    currency?: string | null;
                }[];
            };
            tags: {
                id: string;
                name?: string;
            }[];
            attachments: any[];
            attachmentCount: number;
            activity: {
                id: string;
                action: AuditAction;
                actorUserId: string;
                description: any;
                createdAt: string;
                changes: {
                    oldValues: Record<string, unknown>;
                    newValues: Record<string, unknown>;
                };
            }[];
            userId: string;
            user: User;
            accountId: string;
            account: import("@database/entities").Account;
            categoryId: string | null;
            category: import("@database/entities").Category | null;
            description: string;
            amount: number;
            type: import("@database/entities").TransactionType;
            date: Date;
            currency: string;
            sourceKind: import("@database/entities").TransactionSource;
            sourceRef: string | null;
            notes: string | null;
            location: string | null;
            referenceNumber: string | null;
            aiDisplayName: string | null;
            aiIconKey: string | null;
            transferToAccountId: string | null;
            transferToAccount: import("@database/entities").Account | null;
            transferPairId: string | null;
            transferPair: import("@database/entities").Transaction | null;
            mergedIntoId: string | null;
            mergedInto: import("@database/entities").Transaction | null;
            mergedAt: Date | null;
            duplicateExclusionIds: string[];
            documentRequestId: string | null;
            documentRequest: import("@database/entities").DocumentProcessingRequest | null;
            recurrenceRuleId: string | null;
            recurrenceRule: import("@database/entities").RecurrenceRule | null;
            ledgerEntryId: string | null;
            ledgerEntry: import("@database/entities").LedgerEntry | null;
            metadata: Record<string, unknown> | null;
            createdByUserId: string;
            createdByUser: User;
            updatedByUserId: string | null;
            updatedByUser: User | null;
            lineItems: import("@database/entities").TransactionLineItem[];
            tagLinks: import("@database/entities").TransactionTag[];
            version: number;
            deletedAt: Date | null;
            id: string;
            createdAt: Date;
            updatedAt: Date;
        };
    }>;
    private resolveSplitGroupId;
    private attachInlineImage;
    contextList(userId: string, session: McpSession): Promise<{
        categories: string;
        accounts: string;
        groups: any[];
    }>;
    transactionGetStats(userId: string, data: {
        startDate: string;
        endDate: string;
    }): Promise<{
        income: number;
        expense: number;
        savings: number;
        transactionCount: number;
    }>;
    categoriesList(userId: string, args: {
        type?: string;
        tree?: boolean;
    }): Promise<any[]>;
    categoryCreate(userId: string, data: Record<string, any>): Promise<import("@database/entities").Category>;
    categoryUpdate(userId: string, data: Record<string, any>): Promise<import("@database/entities").Category>;
    categoryDelete(userId: string, id: string): Promise<{
        deleted: boolean;
        id: string;
        category: import("@database/entities").Category;
    }>;
    categoryRecalibrate(userId: string, args: {
        apply?: boolean;
        minConfidence?: number;
        types?: Array<'merge' | 'reparent' | 'iconFix'>;
    }): Promise<{
        analysis: {
            merges: import("@modules/categories/dto/recalibration.dto").MergeSuggestion[];
            reparents: import("@modules/categories/dto/recalibration.dto").ReparentSuggestion[];
            iconFixes: import("@modules/categories/dto/recalibration.dto").IconFixSuggestion[];
        };
        applied: any;
    }>;
    private decodeInlineImage;
    private uploadCategoryIcon;
    budgetsList(userId: string, args: {
        active?: boolean;
    }): Promise<{
        spent: number;
        userId: string;
        user: User;
        name: string;
        amount: number;
        currency: string;
        period: import("@database/entities").RecurrencePeriod;
        scope: import("@database/entities").BudgetScope;
        startDate: Date;
        endDate: Date | null;
        categoryId: string | null;
        category: import("@database/entities").Category | null;
        tagId: string | null;
        tag: import("@database/entities").Tag | null;
        accountId: string | null;
        account: import("@database/entities").Account | null;
        ledgerGroupId: string | null;
        ledgerGroup: import("@database/entities").LedgerGroup | null;
        isActive: boolean;
        alertEnabled: boolean;
        alertThresholdPercent: number;
        aiGenerated: boolean;
        autoRollover: boolean;
        notes: string | null;
        idempotencyKey: string | null;
        deletedAt: Date | null;
        id: string;
        createdAt: Date;
        updatedAt: Date;
    }[]>;
    budgetCreate(userId: string, data: Record<string, any> & {
        budgets?: Record<string, any>[];
    }): Promise<{
        spent: number;
        userId: string;
        user: User;
        name: string;
        amount: number;
        currency: string;
        period: import("@database/entities").RecurrencePeriod;
        scope: import("@database/entities").BudgetScope;
        startDate: Date;
        endDate: Date | null;
        categoryId: string | null;
        category: import("@database/entities").Category | null;
        tagId: string | null;
        tag: import("@database/entities").Tag | null;
        accountId: string | null;
        account: import("@database/entities").Account | null;
        ledgerGroupId: string | null;
        ledgerGroup: import("@database/entities").LedgerGroup | null;
        isActive: boolean;
        alertEnabled: boolean;
        alertThresholdPercent: number;
        aiGenerated: boolean;
        autoRollover: boolean;
        notes: string | null;
        idempotencyKey: string | null;
        deletedAt: Date | null;
        id: string;
        createdAt: Date;
        updatedAt: Date;
    } | {
        created: number;
        budgets: any[];
    }>;
    budgetGetSpent(userId: string, id: string): Promise<{
        spent: number;
        userId: string;
        user: User;
        name: string;
        amount: number;
        currency: string;
        period: import("@database/entities").RecurrencePeriod;
        scope: import("@database/entities").BudgetScope;
        startDate: Date;
        endDate: Date | null;
        categoryId: string | null;
        category: import("@database/entities").Category | null;
        tagId: string | null;
        tag: import("@database/entities").Tag | null;
        accountId: string | null;
        account: import("@database/entities").Account | null;
        ledgerGroupId: string | null;
        ledgerGroup: import("@database/entities").LedgerGroup | null;
        isActive: boolean;
        alertEnabled: boolean;
        alertThresholdPercent: number;
        aiGenerated: boolean;
        autoRollover: boolean;
        notes: string | null;
        idempotencyKey: string | null;
        deletedAt: Date | null;
        id: string;
        createdAt: Date;
        updatedAt: Date;
    }>;
    budgetUpdate(userId: string, data: Record<string, any>): Promise<{
        spent: number;
        userId: string;
        user: User;
        name: string;
        amount: number;
        currency: string;
        period: import("@database/entities").RecurrencePeriod;
        scope: import("@database/entities").BudgetScope;
        startDate: Date;
        endDate: Date | null;
        categoryId: string | null;
        category: import("@database/entities").Category | null;
        tagId: string | null;
        tag: import("@database/entities").Tag | null;
        accountId: string | null;
        account: import("@database/entities").Account | null;
        ledgerGroupId: string | null;
        ledgerGroup: import("@database/entities").LedgerGroup | null;
        isActive: boolean;
        alertEnabled: boolean;
        alertThresholdPercent: number;
        aiGenerated: boolean;
        autoRollover: boolean;
        notes: string | null;
        idempotencyKey: string | null;
        deletedAt: Date | null;
        id: string;
        createdAt: Date;
        updatedAt: Date;
    } & import("@database/entities").Budget>;
    budgetDelete(userId: string, id: string): Promise<{
        deleted: boolean;
        id: string;
        budget: {
            spent: number;
            userId: string;
            user: User;
            name: string;
            amount: number;
            currency: string;
            period: import("@database/entities").RecurrencePeriod;
            scope: import("@database/entities").BudgetScope;
            startDate: Date;
            endDate: Date | null;
            categoryId: string | null;
            category: import("@database/entities").Category | null;
            tagId: string | null;
            tag: import("@database/entities").Tag | null;
            accountId: string | null;
            account: import("@database/entities").Account | null;
            ledgerGroupId: string | null;
            ledgerGroup: import("@database/entities").LedgerGroup | null;
            isActive: boolean;
            alertEnabled: boolean;
            alertThresholdPercent: number;
            aiGenerated: boolean;
            autoRollover: boolean;
            notes: string | null;
            idempotencyKey: string | null;
            deletedAt: Date | null;
            id: string;
            createdAt: Date;
            updatedAt: Date;
        } & import("@database/entities").Budget;
    }>;
    private resolveBudgetRefs;
    groupsList(userId: string): Promise<any[]>;
    groupCreate(userId: string, data: Record<string, any>): Promise<import("@database/entities").LedgerGroup>;
    groupUpdate(userId: string, data: Record<string, any>): Promise<import("@database/entities").LedgerGroup>;
    groupDelete(userId: string, id: string): Promise<{
        deleted: boolean;
        id: string;
        group: import("@database/entities").LedgerGroup;
    }>;
    groupAddMember(userId: string, data: {
        groupId: string;
        email: string;
        role?: string;
    }): Promise<import("@database/entities").LedgerGroupMember>;
    groupCreateExpense(userId: string, data: Record<string, any>): Promise<import("@database/entities").LedgerEntry>;
    groupSettleUp(userId: string, data: {
        groupId: string;
        fromUserId: string;
        toUserId: string;
        amount: number;
    }): Promise<import("@database/entities").LedgerEntry>;
    analyticsSummary(userId: string, data: {
        startDate?: string;
        endDate?: string;
    }): Promise<{
        period: {
            current: {
                startDate: string;
                endDate: string;
            };
            previous: {
                startDate: string;
                endDate: string;
            };
        };
        kpis: {
            income: {
                current: number;
                previous: number;
                change: number;
                changePercentage: number;
                trend: "UP" | "DOWN" | "FLAT";
            };
            expenses: {
                current: number;
                previous: number;
                change: number;
                changePercentage: number;
                trend: "UP" | "DOWN" | "FLAT";
            };
            netSavings: {
                current: number;
                previous: number;
                change: number;
                changePercentage: number;
                trend: "UP" | "DOWN" | "FLAT";
            };
            savingsRate: {
                current: number;
                previous: number;
                change: number;
                changePercentage: number;
                trend: "UP" | "DOWN" | "FLAT";
            };
        };
        categoryBreakdown: {
            totalSpent: number;
            categories: {
                categoryId: string;
                categoryName: string;
                amount: number;
                transactionCount: number;
                percentage: number;
            }[];
        };
        monthlyTrends: {
            month: string;
            income: number;
            expenses: number;
            netCashFlow: number;
            savingsRate: number;
        }[];
        metadata: {
            hasData: boolean;
            transactionCount: number;
            previousTransactionCount: number;
        };
    }>;
    analyticsFinancialOverview(userId: string, data?: Record<string, any>): Promise<{
        period: {
            startDate: string;
            endDate: string;
        };
        summary: {
            totalIncome: number;
            totalExpenses: number;
            netCashFlow: number;
            savingsRate: number;
        };
        accounts: {
            totalBalance: number;
            count: number;
        };
        budgets: {
            totalBudgeted: number;
            totalSpent: number;
            remaining: number;
            utilizationRate: number;
        };
        investments: {
            totalValue: number;
            count: number;
        };
        lendBorrow: {
            totalLent: number;
            totalBorrowed: number;
            netPosition: number;
        };
    }>;
    analyticsMonthlyTrends(userId: string, data?: {
        months?: number;
    }): Promise<{
        period: {
            months: number;
            startDate: string;
            endDate: string;
        };
        trends: {
            month: string;
            income: number;
            expenses: number;
            netCashFlow: number;
            savingsRate: number;
        }[];
    }>;
    callToolSafely(tool: string, args: Record<string, any>, session: McpSession): Promise<any>;
    callTool(tool: string, args: Record<string, any>, session: McpSession): Promise<any>;
    private auditAction;
}

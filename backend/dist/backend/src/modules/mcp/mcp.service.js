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
var McpService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.McpService = exports.TOOL_PERMISSIONS = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const transactions_service_1 = require("../transactions/transactions.service");
const accounts_service_1 = require("../accounts/accounts.service");
const categories_service_1 = require("../categories/categories.service");
const budgets_service_1 = require("../budgets/budgets.service");
const groups_service_1 = require("../groups/groups.service");
const analytics_service_1 = require("../analytics/analytics.service");
const audit_service_1 = require("../audit/audit.service");
const api_tokens_service_1 = require("../api-tokens/api-tokens.service");
const entities_1 = require("../../database/entities");
const entities_2 = require("../../database/entities");
exports.TOOL_PERMISSIONS = {
    accounts_list: [entities_1.ApiTokenScope.READ],
    account_get: [entities_1.ApiTokenScope.READ],
    account_create: [entities_1.ApiTokenScope.WRITE],
    account_update_balance: [entities_1.ApiTokenScope.WRITE],
    transactions_list: [entities_1.ApiTokenScope.READ],
    transaction_create: [entities_1.ApiTokenScope.WRITE],
    transaction_get_stats: [entities_1.ApiTokenScope.READ],
    transactions_bulk_create: [entities_1.ApiTokenScope.WRITE],
    categories_list: [entities_1.ApiTokenScope.READ],
    category_create: [entities_1.ApiTokenScope.WRITE],
    budgets_list: [entities_1.ApiTokenScope.READ],
    budget_create: [entities_1.ApiTokenScope.WRITE],
    budget_get_spent: [entities_1.ApiTokenScope.READ],
    groups_list: [entities_1.ApiTokenScope.READ],
    group_create: [entities_1.ApiTokenScope.WRITE],
    group_add_member: [entities_1.ApiTokenScope.WRITE],
    group_create_expense: [entities_1.ApiTokenScope.WRITE],
    group_settle_up: [entities_1.ApiTokenScope.WRITE],
    analytics_summary: [entities_1.ApiTokenScope.READ],
    analytics_financial_overview: [entities_1.ApiTokenScope.READ],
    analytics_monthly_trends: [entities_1.ApiTokenScope.READ],
};
let McpService = McpService_1 = class McpService {
    constructor(configService, transactionsService, accountsService, categoriesService, budgetsService, groupsService, analyticsService, auditService, apiTokensService) {
        this.configService = configService;
        this.transactionsService = transactionsService;
        this.accountsService = accountsService;
        this.categoriesService = categoriesService;
        this.budgetsService = budgetsService;
        this.groupsService = groupsService;
        this.analyticsService = analyticsService;
        this.auditService = auditService;
        this.apiTokensService = apiTokensService;
        this.logger = new common_1.Logger(McpService_1.name);
    }
    async validateApiKey(apiKey) {
        return this.apiTokensService.validateToken(apiKey);
    }
    hasPermission(token, requiredScopes) {
        return this.apiTokensService.hasScope(token, requiredScopes);
    }
    getToolRequiredScopes(toolName) {
        return exports.TOOL_PERMISSIONS[toolName] || [entities_1.ApiTokenScope.READ];
    }
    async accountsList(userId, _args) {
        return this.accountsService.findAll(userId, {});
    }
    async accountGet(userId, id) {
        return this.accountsService.findOne(id, userId);
    }
    async accountCreate(userId, data) {
        const account = await this.accountsService.create(userId, data);
        await this.auditAction(userId, { accountId: account.id, name: data.name, type: data.type });
        return account;
    }
    async accountUpdateBalance(userId, data) {
        const account = await this.accountsService.updateBalance(data.id, data.amount, userId);
        await this.auditAction(userId, { accountId: data.id, amount: data.amount });
        return account;
    }
    async transactionsList(userId, args) {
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
    async transactionCreate(userId, data) {
        const transaction = await this.transactionsService.create(userId, data);
        await this.auditAction(userId, {
            transactionId: transaction.id,
            amount: data.amount,
            description: data.description,
        });
        return transaction;
    }
    async transactionGetStats(userId, data) {
        return this.transactionsService.getStats(userId, new Date(data.startDate), new Date(data.endDate));
    }
    async transactionsBulkCreate(userId, data) {
        const results = [];
        for (const tx of data.transactions) {
            const created = await this.transactionsService.create(userId, tx);
            results.push(created);
        }
        await this.auditAction(userId, { count: results.length });
        return { created: results.length, transactions: results };
    }
    async categoriesList(userId, args) {
        const { type, tree = true } = args;
        if (tree) {
            return this.categoriesService.findTree(userId);
        }
        return this.categoriesService.findAll(userId, type ? { type } : {});
    }
    async categoryCreate(userId, data) {
        const category = await this.categoriesService.create(userId, data);
        await this.auditAction(userId, { categoryId: category.id, name: data.name, type: data.type });
        return category;
    }
    async budgetsList(userId, args) {
        if (args.active) {
            return this.budgetsService.findActive(userId);
        }
        return this.budgetsService.findAll(userId);
    }
    async budgetCreate(userId, data) {
        const budget = await this.budgetsService.create(userId, data);
        await this.auditAction(userId, { budgetId: budget.id, name: data.name, amount: data.amount });
        return budget;
    }
    async budgetGetSpent(userId, id) {
        return this.budgetsService.findOne(id, userId);
    }
    async groupsList(userId) {
        return this.groupsService.findAll(userId);
    }
    async groupCreate(userId, data) {
        const group = await this.groupsService.create(userId, data);
        await this.auditAction(userId, { groupId: group.id, name: data.name });
        return group;
    }
    async groupAddMember(userId, data) {
        const member = await this.groupsService.addMember(data.groupId, userId, {
            userId: data.email,
            role: data.role,
        });
        await this.auditAction(userId, { groupId: data.groupId, email: data.email, role: data.role });
        return member;
    }
    async groupCreateExpense(userId, data) {
        const expense = await this.groupsService.addTransaction(data.groupId, userId, data);
        await this.auditAction(userId, {
            groupId: data.groupId,
            amount: data.amount,
            description: data.description,
        });
        return expense;
    }
    async groupSettleUp(userId, data) {
        const settlement = await this.groupsService.settleUp(data.groupId, userId, {
            fromUserId: data.fromUserId,
            toUserId: data.toUserId,
            amount: data.amount,
        });
        await this.auditAction(userId, {
            groupId: data.groupId,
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
exports.McpService = McpService = McpService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService,
        transactions_service_1.TransactionsService,
        accounts_service_1.AccountsService,
        categories_service_1.CategoriesService,
        budgets_service_1.BudgetsService,
        groups_service_1.GroupsService,
        analytics_service_1.AnalyticsService,
        audit_service_1.AuditService,
        api_tokens_service_1.ApiTokensService])
], McpService);
//# sourceMappingURL=mcp.service.js.map
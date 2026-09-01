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
Object.defineProperty(exports, "__esModule", { value: true });
exports.McpController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const rxjs_1 = require("rxjs");
const jwt_1 = require("@nestjs/jwt");
const mcp_service_1 = require("./mcp.service");
const api_tokens_service_1 = require("../api-tokens/api-tokens.service");
const entities_1 = require("../../database/entities");
let McpController = class McpController {
    constructor(mcpService, jwtService, apiTokensService) {
        this.mcpService = mcpService;
        this.jwtService = jwtService;
        this.apiTokensService = apiTokensService;
        this.sseClients = new Map();
    }
    async listTools(auth, apiKey) {
        const session = await this.validateAuth(auth, apiKey);
        if (!session) {
            throw new common_1.HttpException('Unauthorized', common_1.HttpStatus.UNAUTHORIZED);
        }
        return {
            tools: [
                {
                    category: 'accounts',
                    tools: [
                        { name: 'accounts_list', description: 'List all accounts', requires: 'read' },
                        { name: 'account_get', description: 'Get account details', requires: 'read' },
                        { name: 'account_create', description: 'Create a new account', requires: 'write' },
                        {
                            name: 'account_update_balance',
                            description: 'Update account balance',
                            requires: 'write',
                        },
                    ],
                },
                {
                    category: 'transactions',
                    tools: [
                        {
                            name: 'transactions_list',
                            description: 'List transactions with filters',
                            requires: 'read',
                        },
                        { name: 'transaction_create', description: 'Create a transaction', requires: 'write' },
                        {
                            name: 'transaction_get_stats',
                            description: 'Get income/expense statistics',
                            requires: 'read',
                        },
                        {
                            name: 'transactions_bulk_create',
                            description: 'Bulk create transactions',
                            requires: 'write',
                        },
                    ],
                },
                {
                    category: 'categories',
                    tools: [
                        {
                            name: 'categories_list',
                            description: 'List categories (tree or flat)',
                            requires: 'read',
                        },
                        { name: 'category_create', description: 'Create a new category', requires: 'write' },
                    ],
                },
                {
                    category: 'budgets',
                    tools: [
                        { name: 'budgets_list', description: 'List all budgets', requires: 'read' },
                        { name: 'budget_create', description: 'Create a new budget', requires: 'write' },
                        { name: 'budget_get_spent', description: 'Get budget spent amount', requires: 'read' },
                    ],
                },
                {
                    category: 'groups',
                    tools: [
                        { name: 'groups_list', description: 'List all groups', requires: 'read' },
                        { name: 'group_create', description: 'Create a new group', requires: 'write' },
                        { name: 'group_add_member', description: 'Add a member to group', requires: 'write' },
                        {
                            name: 'group_create_expense',
                            description: 'Create group expense',
                            requires: 'write',
                        },
                        {
                            name: 'group_settle_up',
                            description: 'Settle debts between members',
                            requires: 'write',
                        },
                    ],
                },
                {
                    category: 'analytics',
                    tools: [
                        {
                            name: 'analytics_summary',
                            description: 'Get financial analytics summary',
                            requires: 'read',
                        },
                        {
                            name: 'analytics_financial_overview',
                            description: 'Get complete financial overview',
                            requires: 'read',
                        },
                        {
                            name: 'analytics_monthly_trends',
                            description: 'Get monthly trends',
                            requires: 'read',
                        },
                    ],
                },
            ],
        };
    }
    async callTool(request, auth, apiKey) {
        const session = await this.validateAuth(auth, apiKey);
        if (!session) {
            throw new common_1.HttpException('Unauthorized', common_1.HttpStatus.UNAUTHORIZED);
        }
        const { tool, arguments: args } = request;
        if (!tool) {
            throw new common_1.HttpException('Tool name is required', common_1.HttpStatus.BAD_REQUEST);
        }
        const requiredScopes = this.mcpService.getToolRequiredScopes(tool);
        const hasPermission = requiredScopes.every((scope) => session.permissions.includes(scope) || session.permissions.includes('admin'));
        if (!hasPermission) {
            throw new common_1.HttpException(`Forbidden: requires ${requiredScopes.join(' or ')} permission`, common_1.HttpStatus.FORBIDDEN);
        }
        try {
            let result;
            switch (tool) {
                case 'accounts_list':
                    result = await this.mcpService.accountsList(session.user.userId, args || {});
                    break;
                case 'account_get':
                    result = await this.mcpService.accountGet(session.user.userId, args.id);
                    break;
                case 'account_create':
                    result = await this.mcpService.accountCreate(session.user.userId, args);
                    break;
                case 'account_update_balance':
                    result = await this.mcpService.accountUpdateBalance(session.user.userId, args);
                    break;
                case 'transactions_list':
                    result = await this.mcpService.transactionsList(session.user.userId, args || {});
                    break;
                case 'transaction_create':
                    result = await this.mcpService.transactionCreate(session.user.userId, args);
                    break;
                case 'transaction_get_stats':
                    result = await this.mcpService.transactionGetStats(session.user.userId, args);
                    break;
                case 'transactions_bulk_create':
                    result = await this.mcpService.transactionsBulkCreate(session.user.userId, args);
                    break;
                case 'categories_list':
                    result = await this.mcpService.categoriesList(session.user.userId, args || {});
                    break;
                case 'category_create':
                    result = await this.mcpService.categoryCreate(session.user.userId, args);
                    break;
                case 'budgets_list':
                    result = await this.mcpService.budgetsList(session.user.userId, args || {});
                    break;
                case 'budget_create':
                    result = await this.mcpService.budgetCreate(session.user.userId, args);
                    break;
                case 'budget_get_spent':
                    result = await this.mcpService.budgetGetSpent(session.user.userId, args.id);
                    break;
                case 'groups_list':
                    result = await this.mcpService.groupsList(session.user.userId);
                    break;
                case 'group_create':
                    result = await this.mcpService.groupCreate(session.user.userId, args);
                    break;
                case 'group_add_member':
                    result = await this.mcpService.groupAddMember(session.user.userId, args);
                    break;
                case 'group_create_expense':
                    result = await this.mcpService.groupCreateExpense(session.user.userId, args);
                    break;
                case 'group_settle_up':
                    result = await this.mcpService.groupSettleUp(session.user.userId, args);
                    break;
                case 'analytics_summary':
                    result = await this.mcpService.analyticsSummary(session.user.userId, args);
                    break;
                case 'analytics_financial_overview':
                    result = await this.mcpService.analyticsFinancialOverview(session.user.userId, args);
                    break;
                case 'analytics_monthly_trends':
                    result = await this.mcpService.analyticsMonthlyTrends(session.user.userId, args);
                    break;
                default:
                    throw new common_1.HttpException(`Unknown tool: ${tool}`, common_1.HttpStatus.BAD_REQUEST);
            }
            return {
                content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
            };
        }
        catch (error) {
            throw new common_1.HttpException(`Tool execution failed: ${error.message}`, common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    sseStream(clientId) {
        const clientIdStr = clientId || `client_${Date.now()}`;
        const subject = new rxjs_1.Subject();
        this.sseClients.set(clientIdStr, subject);
        const disconnect$ = new rxjs_1.Subject();
        const keepAlive$ = (0, rxjs_1.interval)(30000).pipe((0, rxjs_1.map)(() => new MessageEvent('ping', { data: JSON.stringify({ timestamp: Date.now() }) })));
        const events$ = subject
            .asObservable()
            .pipe((0, rxjs_1.map)((event) => new MessageEvent(event.event, { data: JSON.stringify(event.data) })));
        return (0, rxjs_1.merge)(keepAlive$, events$).pipe((0, rxjs_1.takeUntil)(disconnect$));
    }
    healthCheck() {
        return {
            status: 'ok',
            server: 'FMS AI Agent',
            version: '1.0.0',
            transport: 'http',
            connectedClients: this.sseClients.size,
        };
    }
    async validateAuth(auth, apiKey) {
        if (apiKey && apiKey.startsWith('fms_')) {
            const token = await this.mcpService.validateApiKey(apiKey);
            if (!token) {
                return null;
            }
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
        if (auth?.startsWith('Bearer ')) {
            const token = auth.substring(7);
            try {
                const payload = this.jwtService.verify(token);
                const role = payload.role;
                const permissions = role === 'admin' || role === 'super_admin'
                    ? [entities_1.ApiTokenScope.READ, entities_1.ApiTokenScope.WRITE, entities_1.ApiTokenScope.ADMIN]
                    : [entities_1.ApiTokenScope.READ];
                return {
                    user: {
                        userId: payload.sub || payload.id,
                        email: payload.email,
                        role: payload.role,
                        subscriptionTier: payload.subscriptionTier,
                    },
                    permissions,
                };
            }
            catch {
                return null;
            }
        }
        return null;
    }
};
exports.McpController = McpController;
__decorate([
    (0, common_1.Get)('tools'),
    (0, swagger_1.ApiOperation)({ summary: 'List all available MCP tools' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'List of available tools' }),
    (0, swagger_1.ApiResponse)({ status: 401, description: 'Unauthorized' }),
    __param(0, (0, common_1.Headers)('authorization')),
    __param(1, (0, common_1.Headers)('x-agent-api-key')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], McpController.prototype, "listTools", null);
__decorate([
    (0, common_1.Post)('call'),
    (0, swagger_1.ApiOperation)({ summary: 'Call an MCP tool' }),
    (0, swagger_1.ApiHeader)({ name: 'Authorization', description: 'Bearer token' }),
    (0, swagger_1.ApiHeader)({ name: 'x-agent-api-key', description: 'Agent API key' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Tool execution result' }),
    (0, swagger_1.ApiResponse)({ status: 400, description: 'Invalid request' }),
    (0, swagger_1.ApiResponse)({ status: 401, description: 'Unauthorized' }),
    (0, swagger_1.ApiResponse)({ status: 403, description: 'Forbidden - insufficient permissions' }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Headers)('authorization')),
    __param(2, (0, common_1.Headers)('x-agent-api-key')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String]),
    __metadata("design:returntype", Promise)
], McpController.prototype, "callTool", null);
__decorate([
    (0, common_1.Sse)('stream'),
    (0, swagger_1.ApiOperation)({ summary: 'SSE stream for real-time MCP events' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'SSE stream established' }),
    __param(0, (0, common_1.Query)('clientId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", rxjs_1.Observable)
], McpController.prototype, "sseStream", null);
__decorate([
    (0, common_1.Get)('health'),
    (0, swagger_1.ApiOperation)({ summary: 'Check MCP service health' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Service is healthy' }),
    (0, swagger_1.ApiResponse)({ status: 503, description: 'Service unavailable' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], McpController.prototype, "healthCheck", null);
exports.McpController = McpController = __decorate([
    (0, common_1.Controller)('mcp'),
    (0, swagger_1.ApiTags)('MCP (AI Agent Protocol)'),
    __metadata("design:paramtypes", [mcp_service_1.McpService,
        jwt_1.JwtService,
        api_tokens_service_1.ApiTokensService])
], McpController);
//# sourceMappingURL=mcp.controller.js.map
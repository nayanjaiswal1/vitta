"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.McpModule = void 0;
const common_1 = require("@nestjs/common");
const jwt_1 = require("@nestjs/jwt");
const config_1 = require("@nestjs/config");
const typeorm_1 = require("@nestjs/typeorm");
const bull_1 = require("@nestjs/bull");
const mcp_service_1 = require("./mcp.service");
const mcp_controller_1 = require("./mcp.controller");
const mcp_jsonrpc_controller_1 = require("./mcp-jsonrpc.controller");
const mcp_oauth_controller_1 = require("./mcp-oauth.controller");
const entities_1 = require("../../database/entities");
const transactions_module_1 = require("../transactions/transactions.module");
const accounts_module_1 = require("../accounts/accounts.module");
const categories_module_1 = require("../categories/categories.module");
const tags_module_1 = require("../tags/tags.module");
const budgets_module_1 = require("../budgets/budgets.module");
const groups_module_1 = require("../groups/groups.module");
const analytics_module_1 = require("../analytics/analytics.module");
const auth_module_1 = require("../auth/auth.module");
const audit_module_1 = require("../audit/audit.module");
const api_tokens_module_1 = require("../api-tokens/api-tokens.module");
const ai_module_1 = require("../ai/ai.module");
const job_monitor_module_1 = require("../job-monitor/job-monitor.module");
let McpModule = class McpModule {
};
exports.McpModule = McpModule;
exports.McpModule = McpModule = __decorate([
    (0, common_1.Global)(),
    (0, common_1.Module)({
        imports: [
            config_1.ConfigModule,
            typeorm_1.TypeOrmModule.forFeature([entities_1.McpOAuthClient, entities_1.McpAuthCode, entities_1.User]),
            jwt_1.JwtModule.registerAsync({
                imports: [config_1.ConfigModule],
                useFactory: (configService) => ({
                    secret: configService.get('jwt.secret'),
                    signOptions: { expiresIn: '1d' },
                }),
                inject: [config_1.ConfigService],
            }),
            bull_1.BullModule.registerQueue({ name: 'category-recalibration' }),
            transactions_module_1.TransactionsModule,
            accounts_module_1.AccountsModule,
            categories_module_1.CategoriesModule,
            tags_module_1.TagsModule,
            budgets_module_1.BudgetsModule,
            groups_module_1.GroupsModule,
            analytics_module_1.AnalyticsModule,
            auth_module_1.AuthModule,
            audit_module_1.AuditModule,
            api_tokens_module_1.ApiTokensModule,
            ai_module_1.AiModule,
            job_monitor_module_1.JobMonitorModule,
        ],
        controllers: [mcp_controller_1.McpController, mcp_jsonrpc_controller_1.McpJsonRpcController, mcp_oauth_controller_1.McpOAuthController],
        providers: [mcp_service_1.McpService],
        exports: [mcp_service_1.McpService],
    })
], McpModule);
//# sourceMappingURL=mcp.module.js.map
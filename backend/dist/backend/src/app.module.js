"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppModule = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const typeorm_1 = require("@nestjs/typeorm");
const throttler_1 = require("@nestjs/throttler");
const cache_manager_1 = require("@nestjs/cache-manager");
const bull_1 = require("@nestjs/bull");
const schedule_1 = require("@nestjs/schedule");
const core_1 = require("@nestjs/core");
const app_config_1 = require("./config/app.config");
const database_config_1 = require("./config/database.config");
const jwt_config_1 = require("./config/jwt.config");
const redis_config_1 = require("./config/redis.config");
const upload_config_1 = require("./config/upload.config");
const storage_config_1 = require("./config/storage.config");
const entities_1 = require("./database/entities");
const jwt_auth_guard_1 = require("./common/guards/jwt-auth.guard");
const roles_guard_1 = require("./common/guards/roles.guard");
const ownership_guard_1 = require("./common/guards/ownership.guard");
const demo_restriction_guard_1 = require("./common/guards/demo-restriction.guard");
const throttler_2 = require("@nestjs/throttler");
const feature_access_module_1 = require("./common/modules/feature-access.module");
const dynamic_feature_module_1 = require("./common/modules/dynamic-feature.module");
const storage_module_1 = require("./common/storage/storage.module");
const auth_module_1 = require("./modules/auth/auth.module");
const accounts_module_1 = require("./modules/accounts/accounts.module");
const transactions_module_1 = require("./modules/transactions/transactions.module");
const categories_module_1 = require("./modules/categories/categories.module");
const tags_module_1 = require("./modules/tags/tags.module");
const budgets_module_1 = require("./modules/budgets/budgets.module");
const groups_module_1 = require("./modules/groups/groups.module");
const investments_module_1 = require("./modules/investments/investments.module");
const lend_borrow_module_1 = require("./modules/lend-borrow/lend-borrow.module");
const user_search_module_1 = require("./modules/user-search/user-search.module");
const invitations_module_1 = require("./modules/invitations/invitations.module");
const shared_expenses_module_1 = require("./modules/shared-expenses/shared-expenses.module");
const notifications_module_1 = require("./modules/notifications/notifications.module");
const analytics_module_1 = require("./modules/analytics/analytics.module");
const dashboard_module_1 = require("./modules/dashboard/dashboard.module");
const ai_module_1 = require("./modules/ai/ai.module");
const import_module_1 = require("./modules/import/import.module");
const email_module_1 = require("./modules/email/email.module");
const chat_module_1 = require("./modules/chat/chat.module");
const document_processing_module_1 = require("./modules/document-processing/document-processing.module");
const admin_module_1 = require("./modules/admin/admin.module");
const sessions_module_1 = require("./modules/sessions/sessions.module");
const subscriptions_module_1 = require("./modules/subscriptions/subscriptions.module");
const gdpr_module_1 = require("./modules/gdpr/gdpr.module");
const export_module_1 = require("./modules/export/export.module");
const audit_module_1 = require("./modules/audit/audit.module");
const insights_module_1 = require("./modules/insights/insights.module");
const households_module_1 = require("./modules/households/households.module");
const statement_sync_module_1 = require("./modules/statement-sync/statement-sync.module");
const change_history_module_1 = require("./modules/change-history/change-history.module");
const dashboard_preferences_module_1 = require("./modules/dashboard-preferences/dashboard-preferences.module");
const reports_module_1 = require("./modules/reports/reports.module");
const training_data_module_1 = require("./modules/training-data/training-data.module");
const health_module_1 = require("./modules/health/health.module");
const job_monitor_module_1 = require("./modules/job-monitor/job-monitor.module");
const settings_module_1 = require("./modules/settings/settings.module");
const oauth_module_1 = require("./modules/oauth/oauth.module");
const balance_snapshots_module_1 = require("./modules/balance-snapshots/balance-snapshots.module");
const data_quality_module_1 = require("./modules/data-quality/data-quality.module");
const mcp_module_1 = require("./modules/mcp/mcp.module");
const api_tokens_module_1 = require("./modules/api-tokens/api-tokens.module");
const splitwise_module_1 = require("./modules/splitwise/splitwise.module");
let AppModule = class AppModule {
};
exports.AppModule = AppModule;
exports.AppModule = AppModule = __decorate([
    (0, common_1.Module)({
        imports: [
            config_1.ConfigModule.forRoot({
                isGlobal: true,
                load: [app_config_1.appConfig, database_config_1.databaseConfig, jwt_config_1.jwtConfig, redis_config_1.redisConfig, upload_config_1.uploadConfig, storage_config_1.storageConfig],
            }),
            typeorm_1.TypeOrmModule.forRootAsync({
                imports: [config_1.ConfigModule],
                useFactory: (configService) => ({
                    ...configService.get('database'),
                    autoLoadEntities: true,
                }),
                inject: [config_1.ConfigService],
            }),
            throttler_1.ThrottlerModule.forRoot([
                {
                    name: 'short',
                    ttl: 10000,
                    limit: 20,
                },
                {
                    name: 'medium',
                    ttl: 60000,
                    limit: 100,
                },
            ]),
            cache_manager_1.CacheModule.register({
                isGlobal: true,
                ttl: 3600,
            }),
            bull_1.BullModule.forRootAsync({
                imports: [config_1.ConfigModule],
                useFactory: (configService) => ({
                    redis: {
                        host: configService.get('redis.host'),
                        port: configService.get('redis.port'),
                        password: configService.get('redis.password'),
                        tls: configService.get('redis.tls') ? {} : undefined,
                    },
                }),
                inject: [config_1.ConfigService],
            }),
            schedule_1.ScheduleModule.forRoot(),
            typeorm_1.TypeOrmModule.forFeature([entities_1.FeatureFlag, entities_1.TierFeatureAccess, entities_1.UserFeatureOverride, entities_1.User]),
            feature_access_module_1.FeatureAccessModule,
            dynamic_feature_module_1.DynamicFeatureModule,
            storage_module_1.StorageModule,
            auth_module_1.AuthModule,
            accounts_module_1.AccountsModule,
            transactions_module_1.TransactionsModule,
            categories_module_1.CategoriesModule,
            tags_module_1.TagsModule,
            budgets_module_1.BudgetsModule,
            groups_module_1.GroupsModule,
            shared_expenses_module_1.SharedExpensesModule,
            investments_module_1.InvestmentsModule,
            lend_borrow_module_1.LendBorrowModule,
            user_search_module_1.UserSearchModule,
            invitations_module_1.InvitationsModule,
            notifications_module_1.NotificationsModule.forRoot(),
            analytics_module_1.AnalyticsModule,
            dashboard_module_1.DashboardModule,
            ai_module_1.AiModule,
            insights_module_1.InsightsModule,
            import_module_1.ImportModule,
            email_module_1.EmailModule,
            chat_module_1.ChatModule,
            document_processing_module_1.DocumentProcessingModule,
            admin_module_1.AdminModule,
            sessions_module_1.SessionsModule,
            subscriptions_module_1.SubscriptionsModule,
            gdpr_module_1.GdprModule,
            export_module_1.ExportModule,
            audit_module_1.AuditModule,
            statement_sync_module_1.StatementSyncModule,
            change_history_module_1.ChangeHistoryModule,
            dashboard_preferences_module_1.DashboardPreferencesModule,
            reports_module_1.ReportsModule,
            training_data_module_1.TrainingDataModule,
            health_module_1.HealthModule,
            job_monitor_module_1.JobMonitorModule,
            settings_module_1.SettingsModule,
            oauth_module_1.OAuthModule,
            households_module_1.HouseholdsModule,
            balance_snapshots_module_1.BalanceSnapshotsModule,
            data_quality_module_1.DataQualityModule,
            mcp_module_1.McpModule,
            api_tokens_module_1.ApiTokensModule,
            splitwise_module_1.SplitwiseModule,
        ],
        providers: [
            {
                provide: core_1.APP_GUARD,
                useClass: throttler_2.ThrottlerGuard,
            },
            {
                provide: core_1.APP_GUARD,
                useClass: jwt_auth_guard_1.JwtAuthGuard,
            },
            {
                provide: core_1.APP_GUARD,
                useClass: roles_guard_1.RolesGuard,
            },
            {
                provide: core_1.APP_GUARD,
                useClass: ownership_guard_1.OwnershipGuard,
            },
            {
                provide: core_1.APP_GUARD,
                useClass: demo_restriction_guard_1.DemoRestrictionGuard,
            },
        ],
    })
], AppModule);

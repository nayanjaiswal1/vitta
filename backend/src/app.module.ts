import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ThrottlerModule } from '@nestjs/throttler';
import { CacheModule } from '@nestjs/cache-manager';
import { BullModule } from '@nestjs/bull';
import { ScheduleModule } from '@nestjs/schedule';
import { APP_GUARD } from '@nestjs/core';

// Config
import { appConfig } from '@config/app.config';
import { databaseConfig } from '@config/database.config';
import { jwtConfig } from '@config/jwt.config';
import { redisConfig } from '@config/redis.config';
import { uploadConfig } from '@config/upload.config';
import { storageConfig } from '@config/storage.config';

// Entities
import { FeatureFlag, TierFeatureAccess, UserFeatureOverride, User } from '@database/entities';

// Guards
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { RolesGuard } from '@common/guards/roles.guard';
import { OwnershipGuard } from '@common/guards/ownership.guard';
import { DemoRestrictionGuard } from '@common/guards/demo-restriction.guard';
import { ThrottlerGuard } from '@nestjs/throttler';

// Modules
import { FeatureAccessModule } from '@common/modules/feature-access.module';
import { DynamicFeatureModule } from '@common/modules/dynamic-feature.module';
import { StorageModule } from '@common/storage/storage.module';
import { AuthModule } from '@modules/auth/auth.module';
import { AccountsModule } from '@modules/accounts/accounts.module';
import { TransactionsModule } from '@modules/transactions/transactions.module';
import { CategoriesModule } from '@modules/categories/categories.module';
import { TagsModule } from '@modules/tags/tags.module';
import { BudgetsModule } from '@modules/budgets/budgets.module';
import { GroupsModule } from '@modules/groups/groups.module';
import { InvestmentsModule } from '@modules/investments/investments.module';
import { UserSearchModule } from '@modules/user-search/user-search.module';
import { InvitationsModule } from '@modules/invitations/invitations.module';
import { SharedExpensesModule } from '@modules/shared-expenses/shared-expenses.module';
import { NotificationsModule } from '@modules/notifications/notifications.module';
import { AnalyticsModule } from '@modules/analytics/analytics.module';
import { DashboardModule } from '@modules/dashboard/dashboard.module';
import { AiModule } from '@modules/ai/ai.module';
import { ImportModule } from '@modules/import/import.module';
import { EmailModule } from '@modules/email/email.module';
import { ChatModule } from '@modules/chat/chat.module';
import { DocumentProcessingModule } from '@modules/document-processing/document-processing.module';
import { AdminModule } from '@modules/admin/admin.module';
import { SessionsModule } from '@modules/sessions/sessions.module';
import { SubscriptionsModule } from '@modules/subscriptions/subscriptions.module';
import { GdprModule } from '@modules/gdpr/gdpr.module';
import { ExportModule } from '@modules/export/export.module';
import { AuditModule } from '@modules/audit/audit.module';
import { InsightsModule } from '@modules/insights/insights.module';
import { StatementSyncModule } from '@modules/statement-sync/statement-sync.module';
import { ChangeHistoryModule } from '@modules/change-history/change-history.module';
import { DashboardPreferencesModule } from '@modules/dashboard-preferences/dashboard-preferences.module';
import { ReportsModule } from '@modules/reports/reports.module';
import { TrainingDataModule } from '@modules/training-data/training-data.module';
import { HealthModule } from '@modules/health/health.module';
import { JobMonitorModule } from '@modules/job-monitor/job-monitor.module';
import { SettingsModule } from '@modules/settings/settings.module';
import { OAuthModule } from '@modules/oauth/oauth.module';
import { BalanceSnapshotsModule } from '@modules/balance-snapshots/balance-snapshots.module';
import { DataQualityModule } from '@modules/data-quality/data-quality.module';
import { McpModule } from '@modules/mcp/mcp.module';
import { ApiTokensModule } from '@modules/api-tokens/api-tokens.module';
import { SplitwiseModule } from '@modules/splitwise/splitwise.module';

@Module({
  imports: [
    // Configuration
    ConfigModule.forRoot({
      isGlobal: true,
      load: [appConfig, databaseConfig, jwtConfig, redisConfig, uploadConfig, storageConfig],
    }),

    // Database
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        ...configService.get('database')!,
      }),
      inject: [ConfigService],
    }),

    // Rate limiting - tiered limits for better protection
    ThrottlerModule.forRoot({
      throttlers: [
        {
          name: 'short',
          ttl: 10000,
          limit: 20,
        },
        {
          // Named 'default' so the many @Throttle({ default: ... }) overrides apply:
          // throttler v5 only applies an override to a throttler of the same name.
          name: 'default',
          ttl: 60000,
          limit: 100,
        },
      ],
      // Behind Cloudflare -> tunnel -> traefik every request shares one proxy req.ip, so
      // per-IP limits were global. Cloudflare sets CF-Connecting-IP to the real client.
      getTracker: (req: Record<string, any>) => req.headers?.['cf-connecting-ip'] || req.ip,
    }),

    // Caching
    CacheModule.register({
      isGlobal: true,
      ttl: 3600,
    }),

    // Bull Queue
    BullModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        redis: {
          host: configService.get<string>('redis.host'),
          port: configService.get<number>('redis.port'),
          password: configService.get<string>('redis.password'),
          tls: configService.get<boolean>('redis.tls') ? {} : undefined,
        },
      }),
      inject: [ConfigService],
    }),

    // Scheduling
    ScheduleModule.forRoot(),

    // Feature Modules
    // FlagForge Feature Flags - must be registered first
    TypeOrmModule.forFeature([FeatureFlag, TierFeatureAccess, UserFeatureOverride, User]),
    FeatureAccessModule, // Global module for subscription/feature access
    DynamicFeatureModule, // Global module for dynamic feature flags
    StorageModule,

    // FlagForge Feature Flags
    // FlagForgeModule.forRoot({
    //   featureFlag: FeatureFlag,
    //   tierFeatureAccess: TierFeatureAccess,
    //   userFeatureOverride: UserFeatureOverride,
    //   user: User,
    // }),

    AuthModule,
    AccountsModule,
    TransactionsModule,
    CategoriesModule,
    TagsModule,
    BudgetsModule,
    GroupsModule,
    SharedExpensesModule,
    InvestmentsModule,
    UserSearchModule,
    InvitationsModule,
    NotificationsModule.forRoot(),
    AnalyticsModule,
    DashboardModule,
    AiModule,
    InsightsModule,
    ImportModule,
    EmailModule,
    ChatModule,
    DocumentProcessingModule,
    AdminModule,
    SessionsModule,
    SubscriptionsModule,
    GdprModule,
    ExportModule,
    AuditModule,
    StatementSyncModule,
    ChangeHistoryModule,
    DashboardPreferencesModule,
    ReportsModule,
    TrainingDataModule,
    HealthModule,
    JobMonitorModule,
    SettingsModule,
    OAuthModule,
    BalanceSnapshotsModule,
    DataQualityModule,
    McpModule,
    ApiTokensModule,
    SplitwiseModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
    {
      provide: APP_GUARD,
      useClass: OwnershipGuard,
    },
    {
      provide: APP_GUARD,
      useClass: DemoRestrictionGuard,
    },
  ],
})
export class AppModule {}

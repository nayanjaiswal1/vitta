import { Module, Global } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bull';
import { McpService } from './mcp.service';
import { McpController } from './mcp.controller';
import { McpJsonRpcController } from './mcp-jsonrpc.controller';
import { McpOAuthController } from './mcp-oauth.controller';
import { McpOAuthClient, McpAuthCode, User } from '@database/entities';
import { TransactionsModule } from '@modules/transactions/transactions.module';
import { AccountsModule } from '@modules/accounts/accounts.module';
import { CategoriesModule } from '@modules/categories/categories.module';
import { TagsModule } from '@modules/tags/tags.module';
import { BudgetsModule } from '@modules/budgets/budgets.module';
import { GroupsModule } from '@modules/groups/groups.module';
import { AnalyticsModule } from '@modules/analytics/analytics.module';
import { AuthModule } from '@modules/auth/auth.module';
import { AuditModule } from '@modules/audit/audit.module';
import { ApiTokensModule } from '@modules/api-tokens/api-tokens.module';
import { AiModule } from '@modules/ai/ai.module';
import { JobMonitorModule } from '@modules/job-monitor/job-monitor.module';

@Global()
@Module({
  imports: [
    ConfigModule,
    TypeOrmModule.forFeature([McpOAuthClient, McpAuthCode, User]),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get<string>('jwt.secret'),
        signOptions: { expiresIn: '1d' },
      }),
      inject: [ConfigService],
    }),
    BullModule.registerQueue({ name: 'category-recalibration' }),
    TransactionsModule,
    AccountsModule,
    CategoriesModule,
    TagsModule,
    BudgetsModule,
    GroupsModule,
    AnalyticsModule,
    AuthModule,
    AuditModule,
    ApiTokensModule,
    AiModule,
    JobMonitorModule,
  ],
  controllers: [McpController, McpJsonRpcController, McpOAuthController],
  providers: [McpService],
  exports: [McpService],
})
export class McpModule {}

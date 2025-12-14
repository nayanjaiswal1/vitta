import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BudgetsService } from './budgets.service';
import { BudgetsController } from './budgets.controller';
import { Budget, Transaction, Category } from '@database/entities';
import { NotificationsModule } from '@modules/notifications/notifications.module';
import { SubscriptionsModule } from '@modules/subscriptions/subscriptions.module';
import { AuditModule } from '../audit/audit.module';
import { CacheService } from '@common/services/cache.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Budget, Transaction, Category]),
    NotificationsModule,
    SubscriptionsModule,
    AuditModule,
  ],
  controllers: [BudgetsController],
  providers: [BudgetsService, CacheService],
  exports: [BudgetsService],
})
export class BudgetsModule {}

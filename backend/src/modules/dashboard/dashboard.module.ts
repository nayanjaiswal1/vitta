import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';
import { Transaction } from '@database/entities/transaction.entity';
import { Category } from '@database/entities/category.entity';
import { Reminder } from '@database/entities/reminder.entity';
import { BudgetsModule } from '../budgets/budgets.module';

@Module({
  imports: [TypeOrmModule.forFeature([Transaction, Category, Reminder]), BudgetsModule],
  controllers: [DashboardController],
  providers: [DashboardService],
  exports: [DashboardService],
})
export class DashboardModule {}

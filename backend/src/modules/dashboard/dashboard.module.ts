import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';
import { Transaction } from '@database/entities/transaction.entity';
import { Category } from '@database/entities/category.entity';
import { Reminder } from '@database/entities/reminder.entity';
import { Budget } from '@database/entities/budget.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Transaction, Category, Reminder, Budget])],
  controllers: [DashboardController],
  providers: [DashboardService],
  exports: [DashboardService],
})
export class DashboardModule {}

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SharedExpensesController } from './shared-expenses.controller';
import { SharedExpensesService } from './shared-expenses.service';
import { LedgerGroup, LedgerGroupMember, LedgerEntry } from '@database/entities';
// TODO: SharedExpenseParticipant/SharedExpenseTransaction removed; using LedgerGroupMember/LedgerEntry
import { TransactionsModule } from '../transactions/transactions.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([LedgerGroup, LedgerGroupMember, LedgerEntry]),
    TransactionsModule,
  ],
  controllers: [SharedExpensesController],
  providers: [SharedExpensesService],
  exports: [SharedExpensesService],
})
export class SharedExpensesModule {}

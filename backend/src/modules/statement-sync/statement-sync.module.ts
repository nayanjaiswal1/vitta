import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Account, Transaction } from '@database/entities';
import { AccountsModule } from '../accounts/accounts.module';
import { TransactionsModule } from '../transactions/transactions.module';
import { ChangeHistoryModule } from '../change-history/change-history.module';
import { StatementSyncController } from './statement-sync.controller';
import { StatementSyncService } from './statement-sync.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Account, Transaction]),
    AccountsModule,
    TransactionsModule,
    ChangeHistoryModule,
  ],
  controllers: [StatementSyncController],
  providers: [StatementSyncService],
})
export class StatementSyncModule {}

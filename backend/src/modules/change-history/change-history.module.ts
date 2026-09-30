import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Account, ChangeSet, Transaction } from '@database/entities';
import { TransactionsModule } from '../transactions/transactions.module';
import { ChangeHistoryController } from './change-history.controller';
import { ChangeHistoryService } from './change-history.service';

@Module({
  imports: [TypeOrmModule.forFeature([ChangeSet, Account, Transaction]), TransactionsModule],
  controllers: [ChangeHistoryController],
  providers: [ChangeHistoryService],
  exports: [ChangeHistoryService],
})
export class ChangeHistoryModule {}

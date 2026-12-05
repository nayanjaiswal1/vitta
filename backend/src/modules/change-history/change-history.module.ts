import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Account, ChangeSet, Transaction } from '@database/entities';
import { TransactionsModule } from '../transactions/transactions.module';
import { GroupsModule } from '../groups/groups.module';
import { ChangeHistoryController } from './change-history.controller';
import { ChangeHistoryService } from './change-history.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([ChangeSet, Account, Transaction]),
    TransactionsModule,
    GroupsModule,
  ],
  controllers: [ChangeHistoryController],
  providers: [ChangeHistoryService],
  exports: [ChangeHistoryService],
})
export class ChangeHistoryModule {}

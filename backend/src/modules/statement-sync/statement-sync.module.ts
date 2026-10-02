import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Account, DocumentUpload, Transaction, User, UserSetting } from '@database/entities';
import { AccountsModule } from '../accounts/accounts.module';
import { TransactionsModule } from '../transactions/transactions.module';
import { ChangeHistoryModule } from '../change-history/change-history.module';
import { StatementSyncController } from './statement-sync.controller';
import { StatementSyncService } from './statement-sync.service';
import { StatementUploadsService } from './statement-uploads.service';
import { AiModule } from '../ai/ai.module';
import { ImportModule } from '../import/import.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Account, Transaction, DocumentUpload, User, UserSetting]),
    AiModule,
    ImportModule,
    AccountsModule,
    TransactionsModule,
    ChangeHistoryModule,
  ],
  controllers: [StatementSyncController],
  providers: [StatementSyncService, StatementUploadsService],
})
export class StatementSyncModule {}

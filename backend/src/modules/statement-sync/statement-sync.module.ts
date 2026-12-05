import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bull';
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
import { GroupsModule } from '../groups/groups.module';
import { JobMonitorModule } from '../job-monitor/job-monitor.module';
import { STATEMENT_SYNC_QUEUE, StatementSyncProcessor } from './statement-sync.processor';

@Module({
  imports: [
    TypeOrmModule.forFeature([Account, Transaction, DocumentUpload, User, UserSetting]),
    AiModule,
    ImportModule,
    AccountsModule,
    TransactionsModule,
    ChangeHistoryModule,
    GroupsModule,
    JobMonitorModule,
    BullModule.registerQueue({
      name: STATEMENT_SYNC_QUEUE,
      // Never retried: a half-applied sync run again would add its rows twice.
      defaultJobOptions: { attempts: 1, removeOnComplete: 100, removeOnFail: 200 },
    }),
  ],
  controllers: [StatementSyncController],
  providers: [StatementSyncService, StatementUploadsService, StatementSyncProcessor],
})
export class StatementSyncModule {}

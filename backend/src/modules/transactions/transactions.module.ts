import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bull';
import { TransactionsService } from './transactions.service';
import { TransactionsController } from './transactions.controller';
import { TransactionImportService } from './transaction-import.service';
import { TransactionPatternService } from './transaction-pattern.service';
import { TransactionJobsProcessor, TRANSACTION_JOBS_QUEUE } from './transaction-jobs.processor';
import {
  Transaction,
  TransactionLineItem,
  Account,
  Tag,
  Category,
  TransactionPattern,
  AuditLog,
} from '@database/entities';
import { DocumentProcessingRequest } from '@database/entities/document-processing-request.entity';
import { DocumentProcessingResponse } from '@database/entities/document-processing-response.entity';
import { AccountsModule } from '../accounts/accounts.module';
import { AuditModule } from '../audit/audit.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Transaction,
      TransactionLineItem,
      TransactionPattern,
      Account,
      Tag,
      Category,
      AuditLog,
      DocumentProcessingRequest,
      DocumentProcessingResponse,
    ]),
    BullModule.registerQueue({
      name: TRANSACTION_JOBS_QUEUE,
      defaultJobOptions: {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 2000,
        },
        removeOnComplete: true,
        removeOnFail: false,
      },
    }),
    AccountsModule,
    AuditModule,
  ],
  controllers: [TransactionsController],
  providers: [
    TransactionsService,
    TransactionImportService,
    TransactionPatternService,
    TransactionJobsProcessor,
  ],
  exports: [TransactionsService, TransactionImportService, TransactionPatternService],
})
export class TransactionsModule {}

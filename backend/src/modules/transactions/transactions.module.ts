import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bull';
import { TransactionsService } from './transactions.service';
import { TransactionsController } from './transactions.controller';
import { TransactionImportService } from './transaction-import.service';
import { TransactionPatternService } from './transaction-pattern.service';
import { TransactionCollaborationService } from './transaction-collaboration.service';
import { TransactionDocumentIngestionService } from './transaction-document-ingestion.service';
import { TransactionJobsProcessor, TRANSACTION_JOBS_QUEUE } from './transaction-jobs.processor';
import {
  Transaction,
  TransactionLineItem,
  Account,
  Tag,
  Category,
  TransactionPattern,
  AuditLog,
  Expense,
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
      Expense,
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
    TransactionCollaborationService,
    TransactionDocumentIngestionService,
    TransactionImportService,
    TransactionPatternService,
    TransactionJobsProcessor,
  ],
  exports: [
    TransactionsService,
    TransactionCollaborationService,
    TransactionDocumentIngestionService,
    TransactionImportService,
    TransactionPatternService,
  ],
})
export class TransactionsModule {}

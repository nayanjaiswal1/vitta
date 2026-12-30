import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bull';
import { TransactionsService } from './transactions.service';
import { TransactionsController } from './transactions.controller';
import { StatementProcessingController } from './controllers/statement-processing.controller';
import { BulkImportController } from './controllers/bulk-import.controller';
import { FileUploadController } from './controllers/file-upload.controller';
import { TransactionPatternsController } from './controllers/transaction-patterns.controller';
import { TransactionSuggestionsController } from './controllers/transaction-suggestions.controller';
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
  LedgerEntry,
  ChangeSet,
} from '@database/entities';
import { DocumentProcessingRequest } from '@database/entities';
import { DocumentProcessingResponse } from '@database/entities/document-processing-response.entity';
import { AccountsModule } from '../accounts/accounts.module';
import { CategoriesModule } from '../categories/categories.module';
import { AiBulkApplyService } from './ai-bulk-apply.service';
import { AuditModule } from '../audit/audit.module';
import { DocumentProcessingModule } from '../document-processing/document-processing.module';
import { GroupsModule } from '../groups/groups.module';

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
      LedgerEntry,
      DocumentProcessingRequest,
      DocumentProcessingResponse,
      ChangeSet,
    ]),
    BullModule.registerQueue(
      {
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
      },
      {
        name: 'statement-processing',
        defaultJobOptions: {
          attempts: 3,
          backoff: {
            type: 'exponential',
            delay: 5000,
          },
          removeOnComplete: 100,
          removeOnFail: false,
        },
      },
    ),
    AccountsModule,
    CategoriesModule,
    AuditModule,
    forwardRef(() => DocumentProcessingModule),
    forwardRef(() => GroupsModule),
  ],
  controllers: [
    // Before TransactionsController, whose :id route would catch transactions/patterns.
    TransactionPatternsController,
    TransactionsController,
    StatementProcessingController,
    BulkImportController,
    FileUploadController,
    TransactionSuggestionsController,
  ],
  providers: [
    TransactionsService,
    AiBulkApplyService,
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

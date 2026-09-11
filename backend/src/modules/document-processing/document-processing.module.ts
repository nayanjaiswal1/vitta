import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bull';
import { DocumentProcessingController } from './document-processing.controller';
import { DocumentProcessingService } from './document-processing.service';
import { DocumentProcessingProcessor } from './document-processing.processor';
import { DocumentProcessingRequest } from '@database/entities';
import { DocumentProcessingResponse } from '@database/entities/document-processing-response.entity';
import { DocumentProcessingReview } from '@database/entities/document-processing-review.entity';
import { BankStatementTrainingData } from '@database/entities/bank-statement-training-data.entity';
import { User, Account } from '@database/entities';
import { AiModule } from '../ai/ai.module';
import { ImportModule } from '../import/import.module';
import { AccountsModule } from '../accounts/accounts.module';
import { TransactionsModule } from '../transactions/transactions.module';
import { JobMonitorModule } from '../job-monitor/job-monitor.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      DocumentProcessingRequest,
      DocumentProcessingResponse,
      DocumentProcessingReview,
      BankStatementTrainingData,
      User,
      Account,
    ]),
    BullModule.registerQueue({
      name: 'statement-processing',
      defaultJobOptions: {
        attempts: 3, // Retry failed jobs up to 3 times
        backoff: {
          type: 'exponential',
          delay: 5000, // Start with 5 second delay
        },
        removeOnComplete: 100, // Keep last 100 completed jobs
        removeOnFail: 200, // Keep last 200 failed jobs
      },
    }),
    AiModule,
    ImportModule, // Import for bank statement parsers
    AccountsModule, // Import for AccountMatchingService
    forwardRef(() => TransactionsModule),
    JobMonitorModule,
  ],
  controllers: [DocumentProcessingController],
  providers: [DocumentProcessingService, DocumentProcessingProcessor],
  exports: [DocumentProcessingService],
})
export class DocumentProcessingModule {}

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DocumentProcessingController } from './document-processing.controller';
import { DocumentProcessingService } from './document-processing.service';
import { DocumentProcessingRequest } from '@database/entities/document-processing-request.entity';
import { DocumentProcessingResponse } from '@database/entities/document-processing-response.entity';
import { BankStatementTrainingData } from '@database/entities/bank-statement-training-data.entity';
import { User, Account } from '@database/entities';
import { AiModule } from '../ai/ai.module';
import { ImportModule } from '../import/import.module';
import { AccountsModule } from '../accounts/accounts.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      DocumentProcessingRequest,
      DocumentProcessingResponse,
      BankStatementTrainingData,
      User,
      Account,
    ]),
    AiModule,
    ImportModule, // Import for bank statement parsers
    AccountsModule, // Import for AccountMatchingService
  ],
  controllers: [DocumentProcessingController],
  providers: [DocumentProcessingService],
  exports: [DocumentProcessingService],
})
export class DocumentProcessingModule {}

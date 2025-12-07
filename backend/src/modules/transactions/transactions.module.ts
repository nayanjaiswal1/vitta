import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TransactionsService } from './transactions.service';
import { TransactionsController } from './transactions.controller';
import { TransactionImportService } from './transaction-import.service';
import { TransactionPatternService } from './transaction-pattern.service';
import {
  Transaction,
  TransactionLineItem,
  Account,
  Tag,
  Category,
  TransactionPattern,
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
      DocumentProcessingRequest,
      DocumentProcessingResponse,
    ]),
    AccountsModule,
    AuditModule,
  ],
  controllers: [TransactionsController],
  providers: [TransactionsService, TransactionImportService, TransactionPatternService],
  exports: [TransactionsService, TransactionImportService, TransactionPatternService],
})
export class TransactionsModule {}

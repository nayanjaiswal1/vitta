import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ImportService } from './import.service';
import { ImportController } from './import.controller';
import { ImportLog, Transaction } from '@database/entities';
import { PdfParserService } from './pdf-parser.service';
import { PasswordGeneratorService } from './password-generator.service';
import { PasswordHandlerService } from './password-handler.service';
import { BankStatementRegexParserService } from './bank-statement-regex-parser.service';
import { BankStatementAiParserService } from './bank-statement-ai-parser.service';
import { BankStatementParserService } from './bank-statement-parser.service';
import { StatementMetadataExtractorService } from './statement-metadata-extractor.service';
import { AiModule } from '../ai/ai.module';
import { AccountsModule } from '../accounts/accounts.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([ImportLog, Transaction]),
    AiModule, // Import AiModule for GeminiService
    AccountsModule,
  ],
  controllers: [ImportController],
  providers: [
    ImportService,
    PdfParserService,
    PasswordGeneratorService,
    PasswordHandlerService,
    BankStatementRegexParserService,
    BankStatementAiParserService,
    BankStatementParserService,
    StatementMetadataExtractorService,
  ],
  exports: [
    ImportService,
    BankStatementParserService,
    PdfParserService,
    PasswordGeneratorService,
    PasswordHandlerService,
    StatementMetadataExtractorService,
  ],
})
export class ImportModule { }

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ImportService } from './import.service';
import { ImportController } from './import.controller';
import { ImportLog, Transaction, Account } from '@database/entities';
import { PdfParserService } from './pdf-parser.service';
import { PasswordGeneratorService } from './password-generator.service';
import { PasswordHandlerService } from './password-handler.service';
import { BankStatementRegexParserService } from './bank-statement-regex-parser.service';
import { BankStatementAiParserService } from './bank-statement-ai-parser.service';
import { BankStatementParserService } from './bank-statement-parser.service';
import { StatementMetadataExtractorService } from './statement-metadata-extractor.service';
import { StatementNormalizerService } from './statement-parsing/statement-normalizer.service';
import { StatementParsingPipelineService } from './statement-parsing/statement-parsing-pipeline.service';
import { StatementValidationService } from './statement-parsing/statement-validation.service';
import { StatementDeduplicationService } from './statement-parsing/statement-deduplication.service';
import { StatementParserPluginRegistryService } from './statement-parsing/statement-parser-plugin-registry.service';
import { RegexStatementParserPlugin } from './statement-parsing/regex-statement-parser.plugin';
import { TableStatementParserPlugin } from './statement-parsing/table-statement-parser.plugin';
import { CreditCardStatementParserService } from './credit-card-statement-parser.service';
import { CreditCardStatementParserPlugin } from './statement-parsing/credit-card-statement-parser.plugin';
import { OneCardStatementParserService } from './onecard-statement-parser.service';
import { OneCardStatementParserPlugin } from './statement-parsing/onecard-statement-parser.plugin';
import { StatementAiGatewayService } from './statement-parsing/statement-ai-gateway.service';
import { GeminiStatementAiProvider } from './statement-parsing/gemini-statement-ai.provider';
import { OpenAiStatementAiProvider } from './statement-parsing/openai-statement-ai.provider';
import { LocalStatementAiProvider } from './statement-parsing/local-statement-ai.provider';
import { AnthropicStatementAiProvider } from './statement-parsing/anthropic-statement-ai.provider';
import { AiModule } from '../ai/ai.module';
import { AccountsModule } from '../accounts/accounts.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([ImportLog, Transaction, Account]),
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
    StatementNormalizerService,
    StatementParsingPipelineService,
    StatementValidationService,
    StatementDeduplicationService,
    StatementParserPluginRegistryService,
    RegexStatementParserPlugin,
    TableStatementParserPlugin,
    CreditCardStatementParserService,
    CreditCardStatementParserPlugin,
    OneCardStatementParserService,
    OneCardStatementParserPlugin,
    StatementAiGatewayService,
    GeminiStatementAiProvider,
    OpenAiStatementAiProvider,
    LocalStatementAiProvider,
    AnthropicStatementAiProvider,
  ],
  exports: [
    ImportService,
    BankStatementParserService,
    PdfParserService,
    PasswordGeneratorService,
    PasswordHandlerService,
    StatementMetadataExtractorService,
    StatementNormalizerService,
    StatementParsingPipelineService,
  ],
})
export class ImportModule {}

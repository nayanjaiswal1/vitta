import { Injectable, Logger } from '@nestjs/common';
import { BankStatementParseResult } from './bank-statement-regex-parser.service';
import { PdfParserService, PdfParseResult } from './pdf-parser.service';
import { PasswordHandlerService } from './password-handler.service';
import { User } from '@/database/entities/user.entity';
import { StatementProcessingMethod } from '../document-processing/dto/process-statement-with-password.dto';
import { DocumentProcessingProvider } from '@database/entities/document-processing-request.entity';
import { StatementNormalizerService } from './statement-parsing/statement-normalizer.service';
import { StatementParsingPipelineService } from './statement-parsing/statement-parsing-pipeline.service';

export interface BankStatementParseOptions {
  userId: string;
  user: User;
  filePath: string;
  password?: string;
  passwords?: string[];
  accountName?: string;
  processingMethod?: StatementProcessingMethod;
  aiProvider?: DocumentProcessingProvider.OPENAI | DocumentProcessingProvider.GEMINI;
  storeTrainingData?: boolean;
  useAutoGeneration?: boolean;
}

export interface BankStatementFullResult extends BankStatementParseResult {
  pdfData: PdfParseResult;
  processingTimeMs: number;
  tokensUsed?: number;
  cost?: number;
  fallbackUsed?: boolean;
  comparisonData?: {
    deterministicConfidence?: number;
    aiConfidence?: number;
    methodChosen: string;
    reason: string;
  };
  validationIssues?: Array<{ code: string; severity: string; message: string }>;
  [key: string]: unknown;
}

@Injectable()
export class BankStatementParserService {
  private readonly logger = new Logger(BankStatementParserService.name);

  constructor(
    private readonly pdfParserService: PdfParserService,
    private readonly passwordHandlerService: PasswordHandlerService,
    private readonly statementNormalizer: StatementNormalizerService,
    private readonly statementParsingPipeline: StatementParsingPipelineService,
  ) {}

  async parseStatement(options: BankStatementParseOptions): Promise<BankStatementFullResult> {
    const startTime = Date.now();

    this.logger.log(
      `Starting bank statement parsing for user ${options.userId} with method: ${options.processingMethod || 'auto'}`,
    );

    const pdfData = await this.extractPdfWithPassword(options);
    const normalizedDocument = this.statementNormalizer.normalizePdf(options.filePath, pdfData);
    const pipelineResult = await this.statementParsingPipeline.parse(
      normalizedDocument,
      this.mapProcessingMethod(options.processingMethod),
      options.aiProvider === DocumentProcessingProvider.OPENAI ? 'openai' : undefined,
    );
    const processingTimeMs = Date.now() - startTime;

    this.logger.log(
      `Statement parsing completed in ${processingTimeMs}ms. ` +
        `Method: ${pipelineResult.method}, Transactions: ${pipelineResult.transactions.length}, ` +
        `Confidence: ${pipelineResult.confidence}%`,
    );

    return {
      transactions: pipelineResult.transactions,
      openingBalance: pipelineResult.openingBalance,
      closingBalance: pipelineResult.closingBalance,
      accountNumber: pipelineResult.accountNumber,
      bankName: pipelineResult.bankName,
      statementPeriod: pipelineResult.statementPeriod,
      confidence: pipelineResult.confidence,
      method: pipelineResult.method,
      parserNotes: pipelineResult.parserNotes,
      pdfData,
      processingTimeMs,
      tokensUsed: pipelineResult.tokensUsed,
      cost: pipelineResult.cost,
      fallbackUsed: pipelineResult.fallbackUsed,
      comparisonData: pipelineResult.comparisonData,
      validationIssues: pipelineResult.validationIssues,
      aiProvider: pipelineResult.aiProvider,
    };
  }

  private async extractPdfWithPassword(
    options: BankStatementParseOptions,
  ): Promise<PdfParseResult> {
    try {
      return await this.pdfParserService.parsePdf(options.filePath);
    } catch (error: any) {
      if (error.response?.error !== 'PASSWORD_REQUIRED') {
        throw error;
      }

      this.logger.log('PDF is password-protected, attempting to unlock...');

      const result = await this.passwordHandlerService.attemptUnlock(options.filePath, {
        userPassword: options.password,
        storedPassword: options.passwords?.[0],
        passwordHints: options.passwords?.slice(1),
        user: options.user,
        accountName: options.accountName,
        enableAutoGeneration: options.useAutoGeneration !== false,
        maxAttempts: 20,
      });

      return {
        text: result.text,
        numPages: result.numPages,
        metadata: result.metadata,
        isPasswordProtected: true,
        passwordUsed: result.passwordUsed,
        tables: result.tables,
        confidence: 85,
      };
    }
  }

  private mapProcessingMethod(
    processingMethod?: StatementProcessingMethod,
  ): 'auto' | 'deterministic-only' | 'ai-only' {
    switch (processingMethod) {
      case StatementProcessingMethod.REGEX:
        return 'deterministic-only';
      case StatementProcessingMethod.AI:
        return 'ai-only';
      case StatementProcessingMethod.AUTO:
      default:
        return 'auto';
    }
  }
}

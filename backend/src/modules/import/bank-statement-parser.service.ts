import { Injectable, Logger } from '@nestjs/common';
import {
  BankStatementRegexParserService,
  BankStatementParseResult,
} from './bank-statement-regex-parser.service';
import { BankStatementAiParserService } from './bank-statement-ai-parser.service';
import { PdfParserService, PdfParseResult } from './pdf-parser.service';
import { PasswordHandlerService } from './password-handler.service';
import { User } from '@/database/entities/user.entity';
import { StatementProcessingMethod } from '../document-processing/dto/process-statement-with-password.dto';

export interface BankStatementParseOptions {
  userId: string;
  user: User;
  filePath: string;
  password?: string;
  passwords?: string[];
  accountName?: string;
  processingMethod?: StatementProcessingMethod;
  storeTrainingData?: boolean;
  useAutoGeneration?: boolean; // Whether to auto-generate passwords from user data
}

export interface BankStatementFullResult extends BankStatementParseResult {
  pdfData: PdfParseResult;
  processingTimeMs: number;
  tokensUsed?: number;
  cost?: number;
  fallbackUsed?: boolean;
  comparisonData?: {
    regexConfidence: number;
    aiConfidence: number;
    methodChosen: string;
    reason: string;
  };
  [key: string]: unknown; // Index signature for compatibility with ParseResult
}

@Injectable()
export class BankStatementParserService {
  private readonly logger = new Logger(BankStatementParserService.name);

  // Confidence threshold for regex parser (if below, fallback to AI)
  // Can be configured via environment variable
  private readonly REGEX_CONFIDENCE_THRESHOLD = parseInt(
    process.env.REGEX_CONFIDENCE_THRESHOLD || '70',
    10,
  );

  // Minimum AI confidence to accept results
  private readonly MIN_AI_CONFIDENCE = parseInt(process.env.MIN_AI_CONFIDENCE || '60', 10);

  constructor(
    private readonly pdfParserService: PdfParserService,
    private readonly regexParserService: BankStatementRegexParserService,
    private readonly aiParserService: BankStatementAiParserService,
    private readonly passwordHandlerService: PasswordHandlerService,
  ) {}

  /**
   * Main entry point for bank statement parsing
   * Handles password attempts and chooses parsing strategy
   */
  async parseStatement(options: BankStatementParseOptions): Promise<BankStatementFullResult> {
    const startTime = Date.now();

    this.logger.log(
      `Starting bank statement parsing for user ${options.userId} with method: ${options.processingMethod || 'auto'}`,
    );

    // Step 1: Extract PDF content (with password handling)
    const pdfData = await this.extractPdfWithPassword(options);

    // Step 2: Choose parsing strategy based on processing method
    let result: BankStatementParseResult;
    let comparisonData: any;

    switch (options.processingMethod) {
      case StatementProcessingMethod.REGEX:
        result = await this.parseWithRegex(pdfData);
        break;

      case StatementProcessingMethod.AI:
        result = await this.parseWithAI(options.filePath, pdfData);
        break;

      case StatementProcessingMethod.AUTO:
      default:
        const hybridResult = await this.parseWithHybridStrategy(options.filePath, pdfData);
        result = hybridResult.result;
        comparisonData = hybridResult.comparisonData;
        break;
    }

    const processingTimeMs = Date.now() - startTime;

    this.logger.log(
      `Statement parsing completed in ${processingTimeMs}ms. ` +
        `Method: ${result.method}, Transactions: ${result.transactions.length}, ` +
        `Confidence: ${result.confidence}%`,
    );

    return {
      ...result,
      pdfData,
      processingTimeMs,
      comparisonData,
    };
  }

  /**
   * Extract PDF content with password attempts
   */
  private async extractPdfWithPassword(
    options: BankStatementParseOptions,
  ): Promise<PdfParseResult> {
    try {
      // Try parsing without password first
      return await this.pdfParserService.parsePdf(options.filePath);
    } catch (error: any) {
      // Check if it's a password error
      if (error.response?.error !== 'PASSWORD_REQUIRED') {
        throw error;
      }

      // PDF is password-protected, use PasswordHandlerService
      this.logger.log('PDF is password-protected, attempting to unlock...');

      const result = await this.passwordHandlerService.attemptUnlock(options.filePath, {
        userPassword: options.password,
        storedPassword: options.passwords?.[0], // First password is typically stored
        passwordHints: options.passwords?.slice(1), // Rest are hints
        user: options.user,
        accountName: options.accountName,
        enableAutoGeneration: options.useAutoGeneration !== false,
        maxAttempts: 20, // User requirement: 20 attempts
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

  /**
   * Parse using regex parser only
   */
  private async parseWithRegex(pdfData: PdfParseResult): Promise<BankStatementParseResult> {
    this.logger.log('Using regex-based parser');
    return await this.regexParserService.parseStatement(pdfData.text, pdfData.tables);
  }

  /**
   * Parse using AI parser only
   */
  private async parseWithAI(
    filePath: string,
    pdfData: PdfParseResult,
  ): Promise<BankStatementParseResult> {
    this.logger.log('Using AI-based parser (Gemini)');

    const aiResult = await this.aiParserService.parseStatement({
      pdfText: pdfData.text,
      includeConfidence: true,
    });

    return this.aiParserService.validateAndEnhance(aiResult);
  }

  /**
   * Hybrid strategy: Try regex first, fallback to AI if confidence is low
   */
  private async parseWithHybridStrategy(
    filePath: string,
    pdfData: PdfParseResult,
  ): Promise<{
    result: BankStatementParseResult;
    comparisonData: any;
  }> {
    this.logger.log('Using hybrid parsing strategy (regex → AI fallback)');

    // Step 1: Try regex parser
    const regexResult = await this.regexParserService.parseStatement(pdfData.text, pdfData.tables);

    this.logger.log(
      `Regex parser: ${regexResult.transactions.length} transactions, ` +
        `confidence: ${regexResult.confidence}%`,
    );

    // Step 2: Check if regex confidence is acceptable
    if (regexResult.confidence >= this.REGEX_CONFIDENCE_THRESHOLD) {
      this.logger.log('Regex confidence sufficient, using regex results');

      return {
        result: regexResult,
        comparisonData: {
          regexConfidence: regexResult.confidence,
          methodChosen: 'regex',
          reason: `Regex confidence (${regexResult.confidence}%) above threshold (${this.REGEX_CONFIDENCE_THRESHOLD}%)`,
        },
      };
    }

    // Step 3: Fallback to AI parser
    this.logger.log(
      `Regex confidence (${regexResult.confidence}%) below threshold (${this.REGEX_CONFIDENCE_THRESHOLD}%), ` +
        `falling back to AI parser`,
    );

    const aiResult = await this.aiParserService.parseStatement({
      pdfText: pdfData.text,
      includeConfidence: true,
    });

    const validatedAiResult = this.aiParserService.validateAndEnhance(aiResult);

    this.logger.log(
      `AI parser: ${validatedAiResult.transactions.length} transactions, ` +
        `confidence: ${validatedAiResult.confidence}%`,
    );

    // Step 4: Compare results and choose the best one
    const comparison = this.aiParserService.compareWithRegexResults(validatedAiResult, regexResult);

    let chosenResult: BankStatementParseResult;
    let methodChosen: string;
    let reason: string;

    // Reject low confidence AI results
    if (
      validatedAiResult.confidence < this.MIN_AI_CONFIDENCE &&
      regexResult.transactions.length > 0
    ) {
      this.logger.warn(
        `AI confidence too low (${validatedAiResult.confidence}%), using regex results instead`,
      );
      chosenResult = regexResult;
      methodChosen = 'regex';
      reason = `AI confidence below minimum threshold (${this.MIN_AI_CONFIDENCE}%), falling back to regex`;
    }
    // AI significantly better
    else if (validatedAiResult.confidence > regexResult.confidence + 15) {
      chosenResult = validatedAiResult;
      methodChosen = 'ai';
      reason = `AI confidence (${validatedAiResult.confidence}%) significantly higher than regex (${regexResult.confidence}%)`;
    }
    // AI extracted many more transactions
    else if (validatedAiResult.transactions.length > regexResult.transactions.length * 1.5) {
      chosenResult = validatedAiResult;
      methodChosen = 'ai';
      reason = `AI extracted significantly more transactions (${validatedAiResult.transactions.length} vs ${regexResult.transactions.length})`;
    }
    // Both have similar confidence and transaction count - merge for best coverage
    else if (Math.abs(validatedAiResult.confidence - regexResult.confidence) < 15) {
      chosenResult = this.mergeResults(validatedAiResult, regexResult);
      methodChosen = 'hybrid';
      reason = `Similar confidence (AI: ${validatedAiResult.confidence}%, Regex: ${regexResult.confidence}%) - merged for best coverage`;
    }
    // Regex is better
    else {
      chosenResult = regexResult;
      methodChosen = 'regex';
      reason = `Regex confidence (${regexResult.confidence}%) more reliable than AI (${validatedAiResult.confidence}%)`;
    }

    return {
      result: {
        ...chosenResult,
        method: methodChosen as any,
      },
      comparisonData: {
        regexConfidence: regexResult.confidence,
        aiConfidence: validatedAiResult.confidence,
        regexTransactionCount: regexResult.transactions.length,
        aiTransactionCount: validatedAiResult.transactions.length,
        matchRate: comparison.matchRate,
        differences: comparison.differences,
        methodChosen,
        reason,
      },
    };
  }

  /**
   * Merge AI and regex results
   * Priority: AI as base, add unique transactions from regex
   */
  private mergeResults(
    aiResult: BankStatementParseResult,
    regexResult: BankStatementParseResult,
  ): BankStatementParseResult {
    this.logger.log('Merging AI and regex results');

    const mergedTransactions = [...aiResult.transactions];

    // Create a set of AI transaction signatures for comparison
    const aiSignatures = new Set(
      aiResult.transactions.map(
        (t) => `${t.date}-${t.description.toLowerCase().trim()}-${t.amount}-${t.type}`,
      ),
    );

    // Add unique transactions from regex results
    for (const regexTxn of regexResult.transactions) {
      const signature = `${regexTxn.date}-${regexTxn.description.toLowerCase().trim()}-${regexTxn.amount}-${regexTxn.type}`;

      if (!aiSignatures.has(signature)) {
        mergedTransactions.push(regexTxn);
        this.logger.debug(`Added unique transaction from regex: ${signature}`);
      }
    }

    // Sort by date
    mergedTransactions.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    // Use AI data for account details (usually more accurate)
    return {
      transactions: mergedTransactions,
      openingBalance: aiResult.openingBalance || regexResult.openingBalance,
      closingBalance: aiResult.closingBalance || regexResult.closingBalance,
      accountNumber: aiResult.accountNumber || regexResult.accountNumber,
      bankName: aiResult.bankName || regexResult.bankName,
      statementPeriod: aiResult.statementPeriod || regexResult.statementPeriod,
      confidence: Math.max(aiResult.confidence, regexResult.confidence),
      method: 'ai', // Will be overridden to 'hybrid'
      parserNotes: [
        ...(aiResult.parserNotes || []),
        ...(regexResult.parserNotes || []),
        `Merged results: ${aiResult.transactions.length} from AI, ${regexResult.transactions.length} from regex, ${mergedTransactions.length} total`,
      ],
    };
  }
}

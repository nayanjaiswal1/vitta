import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, FindOptionsWhere } from 'typeorm';
import {
  DocumentProcessingRequest,
  DocumentProcessingProvider,
  DocumentProcessingStatus,
} from '@database/entities';
import { DocumentProcessingResponse } from '@database/entities/document-processing-response.entity';
import { DocumentProcessingReview } from '@database/entities/document-processing-review.entity';
import { AccountType, DocumentReviewStatus, SubscriptionTier } from '@database/entities/enums';
import { User } from '@database/entities';
import { AiService } from '../ai/ai.service';
import { GeminiService } from '../ai/gemini.service';
import { OcrSpaceService } from '../ai/ocr-space.service';
import { BankStatementParserService } from '../import/bank-statement-parser.service';
import { StatementMetadataExtractorService } from '../import/statement-metadata-extractor.service';
import { AccountMatchingService } from '../accounts/account-matching.service';
import { BankStatementTrainingData } from '@/database/entities/bank-statement-training-data.entity';
import { Account } from '@/database/entities/account.entity';
import { TransactionDocumentIngestionService } from '../transactions/transaction-document-ingestion.service';
import { TransactionsService } from '../transactions/transactions.service';
import {
  ProcessStatementWithPasswordDto,
  StatementProcessingMethod,
} from './dto/process-statement-with-password.dto';
import { encrypt, decrypt } from '@/common/utils/encryption.util';
import { setBalanceAsOf } from '../transactions/balance-effects';
import { parseDate } from '../statement-sync/statement-format';
import { ParsedTransaction } from '../import/bank-statement-regex-parser.service';
import { StorageService } from '@common/storage/storage.service';
import { createHash, randomUUID } from 'crypto';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

export interface ProcessDocumentDto {
  userId: string;
  file: Express.Multer.File;
  provider?: DocumentProcessingProvider;
  allowDuplicate?: boolean;
  accountId?: string;
}

export interface ReprocessDocumentDto {
  userId: string;
  originalRequestId: string;
  newProvider?: DocumentProcessingProvider;
  processingMethod?: StatementProcessingMethod;
  aiProvider?: DocumentProcessingProvider.OPENAI | DocumentProcessingProvider.GEMINI;
}

export interface SaveEditedDataDto {
  userId: string;
  responseId: string;
  editedData: Record<string, unknown>;
}

export interface ParseResult {
  transactions?: unknown[];
  confidence?: number;
  pdfData?: {
    text?: string;
    metadata?: unknown;
    passwordUsed?: string;
    tables?: unknown[];
  };
  accountNumber?: string;
  bankName?: string;
  method?: string;
  statementPeriod?: {
    from?: string | Date;
    to?: string | Date;
  };
  [key: string]: unknown;
}

interface StatementProcessingExecutionOptions {
  requestId?: string;
  allowDuplicate?: boolean;
}

const REVIEW_CONFIDENCE_THRESHOLD = 75;

/**
 * The balance a parsed statement proves, and the day it's for: its closing balance on the
 * period's last day (else its last line's), else the running balance of its latest line.
 * Card/loan statements print the amount owed, which is a negative balance in the app.
 */
function closingBalanceAnchor(
  parsed: {
    closingBalance?: number;
    statementPeriod?: { to?: string | Date };
    transactions?: ParsedTransaction[];
  },
  accountType: AccountType | undefined,
): { date: string; amount: number } | null {
  const lines = (parsed.transactions ?? [])
    .map((t) => ({ date: parseDate(t.date), balance: t.balance }))
    .filter((t): t is { date: string; balance: number | undefined } => !!t.date);
  // Latest day wins; on a tie the later line (statements list a day's lines in order).
  const latest = (list: typeof lines) =>
    list.reduce<(typeof lines)[number] | undefined>(
      (a, t) => (!a || t.date >= a.date ? t : a),
      undefined,
    );

  let anchor: { date: string; amount: number } | null = null;
  const closing = Number(parsed.closingBalance);
  if (parsed.closingBalance != null && Number.isFinite(closing)) {
    const date = parseDate(parsed.statementPeriod?.to) ?? latest(lines)?.date;
    if (date) anchor = { date, amount: closing };
  } else {
    const last = latest(
      lines.filter((t) => Number.isFinite(Number(t.balance)) && t.balance != null),
    );
    if (last) anchor = { date: last.date, amount: Number(last.balance) };
  }
  if (!anchor) return null;
  const owed = accountType === AccountType.CARD || accountType === AccountType.LOAN;
  return owed ? { ...anchor, amount: -Math.abs(anchor.amount) } : anchor;
}
const ESSENTIAL_DOCUMENT_FIELDS = ['merchantName', 'amount', 'date'];

@Injectable()
export class DocumentProcessingService {
  private readonly logger = new Logger(DocumentProcessingService.name);

  constructor(
    @InjectRepository(DocumentProcessingRequest)
    private requestRepository: Repository<any>,
    @InjectRepository(DocumentProcessingReview)
    private reviewRepository: Repository<any>,
    @InjectRepository(DocumentProcessingResponse)
    private responseRepository: Repository<any>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(BankStatementTrainingData)
    private trainingDataRepository: Repository<BankStatementTrainingData>,
    @InjectRepository(Account)
    private accountRepository: Repository<Account>,
    private dataSource: DataSource,
    private aiService: AiService,
    private geminiService: GeminiService,
    private ocrSpaceService: OcrSpaceService,
    private readonly bankStatementParser: BankStatementParserService,
    private readonly statementMetadataExtractor: StatementMetadataExtractorService,
    private readonly accountMatchingService: AccountMatchingService,
    private readonly transactionDocumentIngestionService: TransactionDocumentIngestionService,
    private readonly transactionsService: TransactionsService,
    private readonly storageService: StorageService,
  ) {}

  /**
   * Process document with selected provider
   */
  async processDocument(dto: ProcessDocumentDto): Promise<{
    request: DocumentProcessingRequest;
    response: DocumentProcessingResponse;
  }> {
    const { userId, file, provider: requestedProvider, allowDuplicate, accountId } = dto;

    // Get user and subscription tier
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    // AccountId is required for statement uploads but optional for single document/invoice processing
    // If not provided, we'll allow it but without account association

    const fileHash = await this.computeFileHash(file);
    await this.ensureUniqueDocument(userId, fileHash, allowDuplicate);

    // Determine provider based on tier and request
    const provider = await this.determineProvider(user, requestedProvider);

    // Persist the upload through the storage abstraction (S3 when configured) rather than
    // relying on multer's temp path, which the app's own disk won't guarantee past this
    // request - a later reprocess needs to be able to read this file back.
    const storedFile = await this.storageService.storeUploadedFile(file, { folder: 'documents' });

    // Create processing request
    const request = this.requestRepository.create({
      userId,
      fileName: `${Date.now()}-${path.basename(file.originalname)}`,
      originalFileName: file.originalname,
      filePath: storedFile.storageKey,
      fileSizeBytes: String(file.size),
      mimeType: file.mimetype,
      provider,
      status: DocumentProcessingStatus.PENDING,
      subscriptionTier: (user as any).subscriptionTier /* TODO: join Subscription */ || 'FREE',
      accountId: accountId || null,
      providerHistory: [provider],
      fileHash,
      requestPayload: {
        provider: requestedProvider || provider,
        allowDuplicate: !!allowDuplicate,
        accountId: accountId || null,
      },
    });

    await this.requestRepository.save(request);

    try {
      // Update status to processing
      request.status = DocumentProcessingStatus.PROCESSING;
      await this.requestRepository.save(request);

      // Process with selected provider
      const result = await this.processWithProvider(provider, file);

      // Create response record
      const response = this.responseRepository.create({
        requestId: request.id,
        provider,
        responsePayload: result.responsePayload || {},
        extractedData: result.extractedData,
        confidence: result.confidence,
        processingTimeMs: result.processingTimeMs,
        tokensUsed: result.tokensUsed,
        cost: result.cost,
      });

      response.documentSummary = this.buildDocumentSummary(
        response.extractedData,
        response.provider,
        response.confidence,
      );
      response.fieldProvenance = this.buildFieldProvenance(
        response.extractedData,
        response.provider,
        response.confidence,
      );
      response.reviewRequired = false;

      await this.responseRepository.save(response);

      await this.queueReviewIfNeeded(request, response);

      // Update request status
      request.status = DocumentProcessingStatus.COMPLETED;
      await this.requestRepository.save(request);

      return { request, response };
    } catch (error) {
      this.logger.error(`Document processing failed for request ${request.id}`, error);

      // Update request with error
      request.status = DocumentProcessingStatus.FAILED;
      request.errorMessage = error.message;
      await this.requestRepository.save(request);

      throw error;
    }
  }

  /**
   * Reprocess document with different provider
   */
  async reprocessDocument(dto: ReprocessDocumentDto): Promise<{
    original: DocumentProcessingResponse;
    new: DocumentProcessingResponse;
  }> {
    const {
      userId,
      originalRequestId,
      newProvider: requestedProvider,
      processingMethod,
      aiProvider,
    } = dto;
    const newProvider = aiProvider || requestedProvider;

    // Fetch original request
    const originalRequest = await this.requestRepository.findOne({
      where: { id: originalRequestId },
      relations: { responses: true },
    });

    if (!originalRequest) {
      throw new NotFoundException('Original request not found');
    }

    // Verify user owns the request
    if (originalRequest.userId !== userId) {
      throw new ForbiddenException('You do not have access to this request');
    }

    // Fetch the original upload back from durable storage (S3 when configured, local disk
    // otherwise) - originalRequest.filePath is a storage key, not a filesystem path.
    let fileBuffer: Buffer;
    try {
      fileBuffer = await this.storageService.readFile(originalRequest.filePath);
    } catch (error) {
      this.logger.warn(
        `Reprocess failed to read stored file for request ${originalRequest.id}: ${error.message}`,
      );
      throw new BadRequestException('Original file no longer exists');
    }

    // Get user for provider validation
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (newProvider) {
      await this.validateProviderPermissions(user, newProvider);
    }

    // The parsing pipeline (e.g. PdfParserService) reads from a real filesystem path, so
    // re-materialize the fetched bytes as a fresh temp file regardless of storage backend.
    const tempFileName = `reprocess-${randomUUID()}-${originalRequest.originalFileName}`;
    const tempFilePath = path.join(os.tmpdir(), tempFileName);
    await fs.promises.writeFile(tempFilePath, fileBuffer);

    const file: Express.Multer.File = {
      fieldname: 'file',
      originalname: originalRequest.originalFileName,
      encoding: '7bit',
      mimetype: originalRequest.mimeType,
      size: originalRequest.fileSize,
      buffer: fileBuffer,
      path: tempFilePath,
      destination: os.tmpdir(),
      filename: tempFileName,
      stream: null,
    } as Express.Multer.File;

    try {
      if (originalRequest.accountId) {
        const effectiveMethod =
          processingMethod ||
          (newProvider ? this.mapProviderToStatementMethod(newProvider) : undefined) ||
          StatementProcessingMethod.AI;
        const effectiveAiProvider =
          newProvider === DocumentProcessingProvider.OPENAI ||
          newProvider === DocumentProcessingProvider.GEMINI
            ? newProvider
            : undefined;
        const statementRequest = this.requestRepository.create({
          userId,
          accountId: originalRequest.accountId,
          fileName: originalRequest.fileName,
          originalFileName: originalRequest.originalFileName,
          filePath: originalRequest.filePath,
          fileSizeBytes: originalRequest.fileSizeBytes,
          mimeType: originalRequest.mimeType,
          fileHash: originalRequest.fileHash,
          provider: this.resolveStatementProvider(effectiveMethod, effectiveAiProvider),
          status: DocumentProcessingStatus.PENDING,
          subscriptionTier: (user as any).subscriptionTier /* TODO: join Subscription */ || 'FREE',
          originalRequestId: originalRequest.id,
          retryCount: (originalRequest.retryCount || 0) + 1,
          providerHistory: [
            ...(originalRequest.providerHistory || []),
            this.resolveStatementProvider(effectiveMethod, effectiveAiProvider),
          ],
          requestPayload: {
            ...(originalRequest.requestPayload || {}),
            reprocessProvider: newProvider || null,
            processingMethod: effectiveMethod,
            aiProvider: effectiveAiProvider || null,
          },
        });

        await this.requestRepository.save(statementRequest);

        const statementDto: ProcessStatementWithPasswordDto = {
          accountId: originalRequest.accountId,
          rememberPassword: Boolean(originalRequest.requestPayload?.rememberPassword),
          autoGeneratePasswords: originalRequest.requestPayload?.autoGeneratePasswords !== false,
          storeTrainingData: originalRequest.requestPayload?.storeTrainingData !== false,
          overrideWrongAccount: Boolean(originalRequest.requestPayload?.overrideWrongAccount),
          processingMethod: effectiveMethod,
          aiProvider: effectiveAiProvider,
        };

        const statementResult = await this.processStatementWithPassword(
          userId,
          file,
          statementDto,
          {
            requestId: statementRequest.id,
            allowDuplicate: true,
          },
        );

        return {
          original: await this.getLatestResponseForRequest(originalRequestId),
          new: statementResult.response,
        };
      }

      if (!newProvider) {
        throw new BadRequestException('Provider is required for non-statement reprocessing');
      }

      if (originalRequest.providerHistory?.includes(newProvider)) {
        throw new BadRequestException(`Document already processed with ${newProvider}`);
      }

      const newRequest = this.requestRepository.create({
        userId,
        fileName: originalRequest.fileName,
        originalFileName: originalRequest.originalFileName,
        filePath: originalRequest.filePath,
        fileSizeBytes: originalRequest.fileSizeBytes,
        mimeType: originalRequest.mimeType,
        provider: newProvider,
        status: DocumentProcessingStatus.PENDING,
        subscriptionTier: (user as any).subscriptionTier /* TODO: join Subscription */ || 'FREE',
        originalRequestId: originalRequest.id,
        retryCount: (originalRequest.retryCount || 0) + 1,
        providerHistory: [...(originalRequest.providerHistory || []), newProvider],
      });

      await this.requestRepository.save(newRequest);

      newRequest.status = DocumentProcessingStatus.PROCESSING;
      await this.requestRepository.save(newRequest);

      const result = (await this.processWithProvider(newProvider, file)) as {
        responsePayload?: Record<string, unknown>;
        extractedData: Record<string, unknown>;
        confidence: number;
        processingTimeMs: number;
        tokensUsed?: number;
        cost: number;
      };

      const newResponse = this.responseRepository.create({
        requestId: newRequest.id,
        provider: newProvider,
        responsePayload: result.responsePayload || {},
        extractedData: result.extractedData,
        confidence: result.confidence,
        processingTimeMs: result.processingTimeMs,
        tokensUsed: result.tokensUsed,
        cost: result.cost,
      });

      await this.responseRepository.save(newResponse);

      newRequest.status = DocumentProcessingStatus.COMPLETED;
      await this.requestRepository.save(newRequest);

      return {
        original: await this.getLatestResponseForRequest(originalRequestId),
        new: newResponse,
      };
    } catch (error) {
      this.logger.error(`Reprocessing failed for request ${originalRequestId}`, error);
      throw error;
    } finally {
      await fs.promises.unlink(tempFilePath).catch(() => undefined);
    }
  }

  /**
   * Save user-edited data
   */
  async saveEditedData(dto: SaveEditedDataDto): Promise<DocumentProcessingResponse> {
    const { userId, responseId, editedData } = dto;

    const response = await this.responseRepository.findOne({
      where: { id: responseId },
      relations: { request: true },
    });

    if (!response) {
      throw new NotFoundException('Response not found');
    }

    // Verify user owns the response
    if (response.request.userId !== userId) {
      throw new ForbiddenException('You do not have access to this response');
    }

    // Calculate which fields were edited
    const editedFields = this.calculateEditedFields(response.extractedData, editedData);

    // Update response
    response.userEditedData = editedData;
    response.wasEdited = true;
    response.editedFields = editedFields;
    response.editedAt = new Date();
    response.editedByUserId = userId;

    await this.responseRepository.save(response);
    await this.syncTrainingDataCorrection(response.requestId, editedData, editedFields);

    return response;
  }

  /**
   * Get processing history for a request (including all retries)
   */
  async getProcessingHistory(
    userId: string,
    requestId: string,
  ): Promise<{
    original: DocumentProcessingRequest;
    attempts: Array<{
      request: DocumentProcessingRequest;
      response: DocumentProcessingResponse;
    }>;
  }> {
    // Find the original request
    const request = await this.requestRepository.findOne({
      where: { id: requestId },
      relations: { originalRequest: true, retryAttempts: true, responses: true },
    });

    if (!request) {
      throw new NotFoundException('Request not found');
    }

    // Verify user owns the request
    if (request.userId !== userId) {
      throw new ForbiddenException('You do not have access to this request');
    }

    // Determine the root request
    const rootRequest = request.originalRequest || request;

    // Fetch all retry attempts
    const allAttempts = await this.requestRepository.find({
      where: [{ id: rootRequest.id }, { originalRequestId: rootRequest.id }],
      relations: { responses: true },
      order: { createdAt: 'ASC' },
    });

    const attempts = allAttempts.map((req) => ({
      request: req,
      response: (req as any).responses?.[0] || null,
    }));

    return {
      original: rootRequest,
      attempts,
    };
  }

  /**
   * Merge results from multiple providers
   */
  async mergeProviderResults(
    userId: string,
    responseIds: string[],
  ): Promise<{
    merged: Record<string, unknown>;
    sources: Record<string, string>;
    confidence: number;
  }> {
    const responses = await this.responseRepository.find({
      where: responseIds.map((id) => ({ id })),
      relations: { request: true },
    });

    // Verify all responses exist and user owns them
    if (responses.length !== responseIds.length) {
      throw new NotFoundException('Some responses not found');
    }

    for (const response of responses) {
      if (response.request.userId !== userId) {
        throw new ForbiddenException('You do not have access to all responses');
      }
    }

    // Merge data by selecting highest confidence value for each field
    const merged: Record<string, unknown> = {};
    const sources: Record<string, string> = {};
    let totalConfidence = 0;

    const fields = [
      'merchantName',
      'amount',
      'currency',
      'date',
      'category',
      'items',
      'total',
      'tax',
      'tip',
      'paymentMethod',
    ];

    for (const field of fields) {
      let bestValue = null;
      let bestConfidence = 0;
      let bestProvider = '';

      for (const response of responses) {
        const data = response.userEditedData || response.extractedData;
        const value = data[field];

        if (value !== null && value !== undefined) {
          const confidence = response.confidence || 0;
          if (confidence > bestConfidence) {
            bestValue = value;
            bestConfidence = confidence;
            bestProvider = response.provider;
          }
        }
      }

      if (bestValue !== null) {
        merged[field] = bestValue;
        sources[field] = bestProvider;
        totalConfidence += bestConfidence;
      }
    }

    const averageConfidence = totalConfidence / fields.length;

    return {
      merged,
      sources,
      confidence: averageConfidence,
    };
  }

  /**
   * Process document with specific provider
   */
  private async processWithProvider(
    provider: DocumentProcessingProvider,
    file: Express.Multer.File,
  ): Promise<{
    extractedData: Record<string, unknown>;
    confidence: number;
    processingTimeMs: number;
    tokensUsed?: number;
    cost: number;
    responsePayload?: Record<string, unknown>;
  }> {
    const fileBuffer = file.buffer || fs.readFileSync(file.path);

    switch (provider) {
      case DocumentProcessingProvider.OPENAI:
        return this.processWithOpenAI(file.path, fileBuffer, file.mimetype);

      case DocumentProcessingProvider.GEMINI:
        const geminiResult = await this.geminiService.processDocument(
          file.path,
          fileBuffer,
          file.mimetype,
        );
        return {
          extractedData: geminiResult.extractedData,
          confidence: geminiResult.confidence,
          processingTimeMs: geminiResult.processingTimeMs,
          tokensUsed: geminiResult.tokensUsed,
          cost: geminiResult.cost,
        };

      case DocumentProcessingProvider.OCR_SPACE:
        const ocrResult = await this.ocrSpaceService.processDocument(
          file.path,
          fileBuffer,
          file.mimetype,
        );
        return {
          extractedData: ocrResult.extractedData,
          confidence: ocrResult.confidence,
          processingTimeMs: ocrResult.processingTimeMs,
          tokensUsed: ocrResult.tokensUsed,
          cost: ocrResult.cost,
        };

      default:
        throw new BadRequestException(`Unsupported provider: ${provider}`);
    }
  }

  /**
   * Process with OpenAI (using existing AI service)
   */
  private async processWithOpenAI(
    _filePath: string,
    fileBuffer: Buffer,
    mimeType: string,
  ): Promise<{
    extractedData: Record<string, unknown>;
    confidence: number;
    processingTimeMs: number;
    tokensUsed?: number;
    cost: number;
    responsePayload?: Record<string, unknown>;
  }> {
    const startTime = Date.now();

    try {
      // Use existing AI service for OpenAI processing
      const result = await this.aiService.extractTransactionData(fileBuffer, mimeType);

      const processingTimeMs = Date.now() - startTime;

      return {
        extractedData: result,
        confidence: 0.85, // Default confidence
        processingTimeMs,
        tokensUsed: 0,
        cost: 0,
      };
    } catch (error) {
      this.logger.error('OpenAI processing failed', error);
      throw new BadRequestException(`OpenAI processing failed: ${error.message}`);
    }
  }

  /**
   * Determine provider based on user tier and request
   */
  private async determineProvider(
    user: User,
    requestedProvider?: DocumentProcessingProvider,
  ): Promise<DocumentProcessingProvider> {
    const tier =
      (user as any).subscriptionTier /* TODO: join Subscription */ || SubscriptionTier.FREE;

    // If provider explicitly requested, validate permissions
    if (requestedProvider) {
      await this.validateProviderPermissions(user, requestedProvider);
      return requestedProvider;
    }

    // Auto-select based on tier
    switch (tier) {
      case SubscriptionTier.ENTERPRISE:
      case SubscriptionTier.PREMIUM:
        // Premium and Enterprise users get OpenAI by default
        return DocumentProcessingProvider.OPENAI;

      case SubscriptionTier.BASIC:
        // Basic users get Gemini by default
        return this.geminiService.isConfigured()
          ? DocumentProcessingProvider.GEMINI
          : DocumentProcessingProvider.OCR_SPACE;

      case SubscriptionTier.FREE:
      default:
        // Free users get OCR.space
        return DocumentProcessingProvider.OCR_SPACE;
    }
  }

  /**
   * Validate provider permissions based on user tier
   */
  private async validateProviderPermissions(
    user: User,
    provider: DocumentProcessingProvider,
  ): Promise<void> {
    const tier = (
      (user as any).subscriptionTier /* TODO: join Subscription */ || SubscriptionTier.FREE
    ).toLowerCase();

    const permissions = {
      [SubscriptionTier.FREE]: [DocumentProcessingProvider.OCR_SPACE],
      [SubscriptionTier.BASIC]: [
        DocumentProcessingProvider.OCR_SPACE,
        DocumentProcessingProvider.GEMINI,
      ],
      [SubscriptionTier.PREMIUM]: [
        DocumentProcessingProvider.OCR_SPACE,
        DocumentProcessingProvider.GEMINI,
        DocumentProcessingProvider.OPENAI,
      ],
      [SubscriptionTier.ENTERPRISE]: [
        DocumentProcessingProvider.OCR_SPACE,
        DocumentProcessingProvider.GEMINI,
        DocumentProcessingProvider.OPENAI,
      ],
    };

    const allowedProviders = permissions[tier] || permissions[SubscriptionTier.FREE];

    if (!allowedProviders.includes(provider)) {
      this.logger.warn(`Provider ${provider} not allowed for user ${user.id} with tier ${tier}`);
      throw new ForbiddenException(
        `Provider ${provider} is not available for ${tier} tier. Upgrade your subscription to access this provider.`,
      );
    }
  }

  /**
   * Calculate which fields were edited
   */
  private calculateEditedFields(
    original: Record<string, unknown>,
    edited: Record<string, unknown>,
  ): string[] {
    const editedFields: string[] = [];

    for (const key in edited) {
      if (edited[key] !== original[key]) {
        // Deep compare for objects and arrays
        if (JSON.stringify(edited[key]) !== JSON.stringify(original[key])) {
          editedFields.push(key);
        }
      }
    }

    return editedFields;
  }

  /**
   * Get user's processing history
   */
  async getUserHistory(
    userId: string,
    limit: number = 50,
    offset: number = 0,
    accountId?: string,
  ): Promise<DocumentProcessingRequest[]> {
    const where: Record<string, unknown> = { userId };
    if (accountId) {
      where.accountId = accountId;
    }
    // DocumentProcessingRequest is a SoftDeletableEntity (deletedAt via @DeleteDateColumn, not
    // an isDeleted flag) — TypeORM already excludes soft-deleted rows by default for these.

    const requests = await this.requestRepository.find({
      where: where as FindOptionsWhere<DocumentProcessingRequest>,
      relations: { responses: true },
      select: {
        id: true,
        fileName: true,
        originalFileName: true,
        fileSizeBytes: true,
        provider: true,
        status: true,
        errorMessage: true,
        createdAt: true,
        responses: {
          id: true,
          provider: true,
          extractedData: true,
          responsePayload: true,
          confidence: true,
          processingTimeMs: true,
          reviewRequired: true,
          errorMessage: true,
        },
      },
      order: { createdAt: 'DESC' },
      take: limit,
      skip: offset,
    });

    // List view only needs summary fields; the per-transaction arrays (large) are
    // only needed on the single-statement detail endpoint (getRequest).
    for (const request of requests) {
      for (const response of request.responses || []) {
        if (response.extractedData) {
          const summary = { ...(response.extractedData as Record<string, unknown>) };
          delete summary.transactions;
          delete summary.importedTransactionIds;
          response.extractedData = summary;
        }
      }
    }

    return requests.map((request) => this.sortResponsesNewestFirst(request));
  }

  /**
   * Get specific processing request
   */
  async getRequest(userId: string, requestId: string): Promise<DocumentProcessingRequest> {
    const request = await this.requestRepository.findOne({
      where: { id: requestId },
      relations: { responses: true },
    });

    if (!request) {
      throw new NotFoundException('Request not found');
    }

    if (request.userId !== userId) {
      throw new ForbiddenException('You do not have access to this request');
    }

    return this.sortResponsesNewestFirst(request);
  }

  /**
   * Process bank statement with password support and metadata extraction
   */
  async processStatementWithPassword(
    userId: string,
    file: Express.Multer.File,
    dto: ProcessStatementWithPasswordDto,
    options: StatementProcessingExecutionOptions = {},
  ): Promise<{
    request: DocumentProcessingRequest;
    response: DocumentProcessingResponse;
    parseResult: ParseResult;
    validationWarnings?: unknown[];
  }> {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const targetAccount = await this.accountRepository.findOne({
      where: { id: dto.accountId, userId },
    });
    if (!targetAccount) {
      throw new NotFoundException('Account not found');
    }

    const fileHash = await this.computeFileHash(file);
    await this.ensureUniqueDocument(
      userId,
      fileHash,
      options.allowDuplicate || !!options.requestId,
    );

    if (options.requestId) {
      await this.requestRepository.update(
        { id: options.requestId, userId },
        {
          status: DocumentProcessingStatus.PROCESSING,
          errorMessage: null,
        },
      );
    }

    // Get account if provided (to retrieve stored password)
    let account: Account | null = null;
    let storedPassword: string | undefined;

    if (dto.accountId) {
      account = await this.accountRepository.findOne({
        where: { id: dto.accountId, userId },
      });

      if (account?.statementPassword) {
        storedPassword = decrypt(account.statementPassword);
      }
    }

    // Build password list based on priority:
    // 1. If user provided password explicitly, try ONLY that first
    // 2. Otherwise, try stored password and auto-generated ones
    const passwords: string[] = [];

    if (dto.password) {
      // User explicitly provided a password - use ONLY this one
      passwords.push(dto.password);
    } else {
      // No explicit password - try stored and auto-generated
      if (storedPassword) passwords.push(storedPassword);
      if (dto.passwordHints) passwords.push(...dto.passwordHints);
    }

    try {
      // Parse statement with password attempts
      const parseResult = await this.bankStatementParser.parseStatement({
        userId,
        user,
        filePath: file.path,
        passwords: passwords.length > 0 ? passwords : undefined,
        accountName: account?.name,
        processingMethod: dto.processingMethod || StatementProcessingMethod.AI,
        aiProvider:
          dto.aiProvider === DocumentProcessingProvider.OPENAI ||
          dto.aiProvider === DocumentProcessingProvider.GEMINI
            ? dto.aiProvider
            : undefined,
        storeTrainingData: dto.storeTrainingData !== false,
        useAutoGeneration: !dto.password, // Only auto-generate if user didn't provide password
      });

      // Extract comprehensive metadata
      const metadata = this.statementMetadataExtractor.extractMetadata(
        parseResult.pdfData.text,
        parseResult.pdfData.metadata,
      );

      this.logger.log(
        `Extracted ${Object.keys(metadata).filter((k) => metadata[k]).length} metadata fields from statement`,
      );

      // Verify account match if accountId provided
      let validationWarnings = [];
      if (dto.accountId) {
        const accountValidation = await this.accountMatchingService.matchAccountFromStatement(
          userId,
          dto.accountId,
          {
            accountNumberLast4: parseResult.accountNumberLast4 as string,
            bankName: parseResult.bankName,
            accountHolderName: metadata.accountHolderName,
            ifscCode: metadata.ifscCode,
            branchName: metadata.branchName,
          },
        );

        validationWarnings = accountValidation.warnings;

        // If wrong account with high confidence, throw error (user can override)
        if (
          !dto.overrideWrongAccount &&
          !accountValidation.isCorrectAccount &&
          accountValidation.confidence > 80
        ) {
          this.logger.warn(`Account mismatch detected: ${accountValidation.warnings[0].message}`);

          throw new BadRequestException({
            error: 'WRONG_ACCOUNT',
            message: accountValidation.warnings[0].message,
            suggestedAccountId: accountValidation.suggestedAccount?.id,
            suggestedAccountName: accountValidation.suggestedAccount?.name,
            confidence: accountValidation.confidence,
            allowOverride: true,
          });
        }

        if (validationWarnings.length > 0) {
          this.logger.warn(`Statement validation warnings: ${validationWarnings.length}`);
        }
      }

      // Store password if requested
      if (dto.rememberPassword && parseResult.pdfData.passwordUsed && account) {
        account.statementPassword = encrypt(parseResult.pdfData.passwordUsed);
        await this.accountRepository.save(account);

        this.logger.log(`Saved statement password for account ${account.id}`);
      }

      // Update account metadata
      if (account) {
        await this.accountMatchingService.updateAccountMetadata(account.id, {
          accountNumberLast4: parseResult.accountNumberLast4 as string,
          bankName: parseResult.bankName as string,
          metadata: {
            accountHolderName: metadata.accountHolderName,
            branchName: metadata.branchName,
            branchCode: metadata.branchCode,
            ifscCode: metadata.ifscCode,
            swiftCode: metadata.swiftCode,
            sortCode: metadata.sortCode,
            routingNumber: metadata.routingNumber,
            iban: metadata.iban,
            accountType: metadata.accountType,
            lastKnownBalance: parseResult.closingBalance,
            lastBalanceDate: parseResult.statementPeriod?.to
              ? new Date(parseResult.statementPeriod.to)
              : new Date(),
            customerIdFromStatement: metadata.customerIdNumber,
          },
        });

        this.logger.log(`Updated metadata for account ${account.id}`);
      }

      const statementProvider =
        parseResult.aiProvider === 'openai'
          ? DocumentProcessingProvider.OPENAI
          : parseResult.method === 'ai' || parseResult.method === 'hybrid'
            ? DocumentProcessingProvider.GEMINI
            : DocumentProcessingProvider.OCR_SPACE;

      const persisted = await this.dataSource.transaction(async (manager) => {
        const requestRepository = manager.getRepository(DocumentProcessingRequest);
        const request = options.requestId
          ? await requestRepository.findOne({
              where: { id: options.requestId, userId },
            })
          : null;

        const persistedRequest =
          request ||
          (requestRepository as Repository<any>).create({
            userId,
            accountId: dto.accountId,
            fileName: `${Date.now()}-${path.basename(file.originalname)}`,
            originalFileName: file.originalname,
            filePath: file.path,
            fileSizeBytes: String(file.size),
            mimeType: file.mimetype,
            provider: statementProvider,
            status: DocumentProcessingStatus.PENDING,
            subscriptionTier:
              (user as any).subscriptionTier /* TODO: join Subscription */ || SubscriptionTier.FREE,
            providerHistory: [statementProvider],
            fileHash,
            requestPayload: {},
          });

        persistedRequest.accountId = dto.accountId;
        persistedRequest.provider = statementProvider;
        persistedRequest.status = DocumentProcessingStatus.COMPLETED;
        (persistedRequest as any).subscriptionTier =
          (user as any).subscriptionTier /* TODO: join Subscription */ || SubscriptionTier.FREE;
        persistedRequest.fileHash = fileHash;
        persistedRequest.requestPayload = {
          ...(persistedRequest.requestPayload || {}),
          processingMethod: dto.processingMethod || StatementProcessingMethod.AI,
          aiProvider: dto.aiProvider || null,
          rememberPassword: !!dto.rememberPassword,
          autoGeneratePasswords: dto.autoGeneratePasswords !== false,
          storeTrainingData: dto.storeTrainingData !== false,
          overrideWrongAccount: !!dto.overrideWrongAccount,
        };
        persistedRequest.providerHistory = Array.from(
          new Set([...(persistedRequest.providerHistory || []), statementProvider]),
        );

        await requestRepository.save(persistedRequest);

        const response = (
          manager.getRepository(DocumentProcessingResponse) as Repository<any>
        ).create({
          requestId: persistedRequest.id,
          provider: statementProvider,
          responsePayload: {
            validationIssues: parseResult.validationIssues || [],
            comparisonData: parseResult.comparisonData || null,
          },
          extractedData: {
            transactions: parseResult.transactions,
            accountNumberLast4: parseResult.accountNumberLast4 as string,
            bankName: parseResult.bankName,
            openingBalance: parseResult.openingBalance,
            closingBalance: parseResult.closingBalance,
            statementPeriod: parseResult.statementPeriod,
            metadata: metadata,
          },
          confidence: ((parseResult.confidence as number) || 0) / 100,
          processingTimeMs: parseResult.processingTimeMs,
          tokensUsed: parseResult.tokensUsed,
          cost: parseResult.cost,
          reviewRequired: false,
        });

        await manager.getRepository(DocumentProcessingResponse).save(response);

        const importedTransactions =
          await this.transactionDocumentIngestionService.importStatementTransactionsInManager(
            manager,
            {
              userId,
              accountId: dto.accountId!,
              request: persistedRequest,
              response,
              parsedTransactions: (parseResult.transactions as any[]) || [],
            },
          );

        // The statement's closing balance is the account's real balance on that day: set it,
        // with anything recorded after that day added on top.
        const anchor = closingBalanceAnchor(parseResult, account?.type);
        const balanceSet =
          anchor &&
          (await setBalanceAsOf(manager, userId, dto.accountId!, anchor.date, anchor.amount));

        response.extractedData = {
          ...response.extractedData,
          importedTransactionIds: importedTransactions.map((transaction) => transaction.id),
          importedTransactionCount: importedTransactions.length,
          ...(anchor && { balanceAnchor: { ...anchor, changed: !!balanceSet } }),
        };
        response.errorMessage = this.getStatementProcessingMessage(
          parseResult.validationIssues as
            | Array<{ severity?: string; message?: string }>
            | undefined,
          importedTransactions.length,
          parseResult.transactions.length,
        );
        response.documentSummary = this.buildDocumentSummary(
          response.extractedData,
          response.provider,
          response.confidence,
        );
        response.fieldProvenance = this.buildFieldProvenance(
          response.extractedData,
          response.provider,
          response.confidence,
        );
        await manager.getRepository(DocumentProcessingResponse).save(response);

        return { request: persistedRequest, response, importedTransactions };
      });

      const { request, response, importedTransactions } = persisted;

      if (dto.storeTrainingData !== false) {
        try {
          await this.storeTrainingDataWithMetadata(userId, parseResult, metadata, request.id);
        } catch (error) {
          this.logger.error(`Failed to store training data: ${error.message}`);
        }
      }

      this.logger.log(
        `Statement processing completed: ${parseResult.transactions.length} parsed, ` +
          `${importedTransactions.length} imported, ` +
          `${parseResult.method} method, ${parseResult.confidence}% confidence`,
      );

      await this.queueReviewIfNeeded(request, response);

      return {
        request,
        response,
        parseResult,
        validationWarnings: validationWarnings.length > 0 ? validationWarnings : undefined,
      };
    } catch (error) {
      // Handle password-related errors
      if (error.response?.error === 'PASSWORD_REQUIRED') {
        throw new BadRequestException({
          error: 'PASSWORD_REQUIRED',
          message: 'PDF is password-protected. Please provide a password.',
          isPasswordProtected: true,
        });
      }

      if (error.response?.error === 'INVALID_PASSWORD') {
        throw new BadRequestException({
          error: 'INVALID_PASSWORD',
          message: 'Failed to unlock PDF. All password attempts failed.',
          attemptsCount: error.response.attemptsCount,
        });
      }

      // Re-throw WRONG_ACCOUNT error for frontend handling
      if (
        error instanceof BadRequestException &&
        error.getResponse()['error'] === 'WRONG_ACCOUNT'
      ) {
        if (options.requestId) {
          await this.requestRepository.update(
            { id: options.requestId, userId },
            {
              status: DocumentProcessingStatus.FAILED,
              errorMessage: error.message,
            },
          );
        }
        throw error;
      }

      if (options.requestId) {
        await this.requestRepository.update(
          { id: options.requestId, userId },
          {
            status: DocumentProcessingStatus.FAILED,
            errorMessage: error.message,
          },
        );
      }

      this.logger.error(`Statement processing failed: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Store training data with comprehensive metadata
   */
  private async storeTrainingDataWithMetadata(
    userId: string,
    parseResult: ParseResult,
    metadata: Record<string, unknown>,
    documentRequestId?: string,
  ): Promise<void> {
    try {
      const entity = new BankStatementTrainingData();
      entity.userId = userId;
      entity.documentRequestId = documentRequestId || undefined;
      entity.rawPdfText = (parseResult.pdfData?.text as string) || '';
      entity.extractedTables =
        (parseResult.pdfData?.tables as unknown as Record<string, unknown>) || null;
      entity.pdfMetadata =
        (parseResult.pdfData?.metadata as unknown as Record<string, unknown>) || null;
      entity.extractionMethod = (parseResult.method as string) || 'unknown';
      (entity as any).aiExtractedData =
        parseResult.method === 'ai' ? JSON.stringify(parseResult.transactions) : null;
      (entity as any).aiConfidence = String(((parseResult.confidence as number) || 0) / 100);
      entity.bankName = (parseResult.bankName as string) || null;
      entity.accountNumber = (parseResult.accountNumberLast4 as string) || null;
      entity.statementFormat =
        (parseResult.pdfData?.tables as any[])?.length > 0 ? 'table' : 'text';
      entity.statementStartDate = parseResult.statementPeriod?.from
        ? new Date(parseResult.statementPeriod.from as string | Date)
        : null;
      entity.statementEndDate = parseResult.statementPeriod?.to
        ? new Date(parseResult.statementPeriod.to as string | Date)
        : null;

      (entity as any).extendedMetadata = JSON.stringify(metadata);

      (entity as any).overallConfidence = String(((parseResult.confidence as number) || 0) / 100);
      entity.isValidForTraining = ((parseResult.confidence as number) || 0) >= 80;
      (entity as any).trainingWeight = String(((parseResult.confidence as number) || 0) / 100);
      entity.qualityLevel =
        ((parseResult.confidence as number) || 0) >= 90
          ? 'high'
          : ((parseResult.confidence as number) || 0) >= 70
            ? 'medium'
            : 'low';
      entity.processingTimeMs = (parseResult.processingTimeMs as number) || null;
      entity.tokensUsed = (parseResult.tokensUsed as number) || null;
      entity.processingCost = (parseResult.cost as number) || 0;
      entity.transactionCount = (parseResult.transactions as any[])?.length || 0;
      (entity as any).extractionErrors = parseResult.validationIssues || [];
      entity.parserNotes = JSON.stringify(parseResult.parserNotes || []);
      entity.userConsentedToTraining = true;
      entity.dataAnonymized = false;

      await this.trainingDataRepository.save(entity);

      this.logger.log(
        `Stored training data with ${Object.keys(metadata).filter((k) => metadata[k]).length} metadata fields`,
      );
    } catch (error) {
      // Don't fail the entire process if training data storage fails
      this.logger.error(`Failed to store training data: ${error.message}`, error.stack);
    }
  }

  private async syncTrainingDataCorrection(
    requestId: string,
    editedData: Record<string, unknown>,
    editedFields: string[],
  ): Promise<void> {
    const trainingRecord = await this.trainingDataRepository.findOne({
      where: { documentRequestId: requestId },
      order: { createdAt: 'DESC' },
    });

    if (!trainingRecord) {
      return;
    }

    const correctedTransactions = Array.isArray((editedData as any).transactions)
      ? (editedData as any).transactions.length
      : trainingRecord.correctTransactionCount;
    const originalTransactions = trainingRecord.transactionCount || correctedTransactions || 0;

    (trainingRecord as any).userCorrectedData = editedData;
    (trainingRecord as any).correctedFields = editedFields;
    trainingRecord.wasEdited = true;
    trainingRecord.editedAt = new Date();
    trainingRecord.correctTransactionCount = correctedTransactions;
    (trainingRecord as any).extractionAccuracy =
      originalTransactions > 0 && correctedTransactions !== undefined
        ? Math.min(100, (correctedTransactions / (originalTransactions as number)) * 100)
        : trainingRecord.extractionAccuracy;
    trainingRecord.qualityLevel = 'gold';
    trainingRecord.isValidForTraining = true;
    (trainingRecord as any).trainingWeight = String(
      Math.max(Number(trainingRecord.trainingWeight) || 1, 1.25),
    );

    await this.trainingDataRepository.save(trainingRecord);
  }

  /**
   * Find best matching account for email parsing
   * Used to auto-assign expenses from emails to correct account
   */
  async findMatchingAccountForEmail(
    userId: string,
    emailData: {
      accountNumber?: string;
      bankName?: string;
      keywords?: string[];
    },
  ): Promise<{
    accountId: string;
    accountName: string;
    confidence: number;
    matchReason: string;
  } | null> {
    try {
      const matchResult = await this.accountMatchingService.findBestMatchingAccount(
        userId,
        emailData,
      );

      if (matchResult && matchResult.confidence >= 70) {
        return {
          accountId: matchResult.account.id,
          accountName: matchResult.account.name,
          confidence: matchResult.confidence,
          matchReason: matchResult.matchReason,
        };
      }

      return null;
    } catch (error) {
      this.logger.error(`Error finding matching account: ${error.message}`, error.stack);
      return null;
    }
  }

  /**
   * Delete a statement and optionally its associated transactions
   */
  async deleteStatement(
    userId: string,
    importLogId: string,
    deleteTransactions: boolean = false,
  ): Promise<{
    deletedStatement: boolean;
    deletedTransactionsCount: number;
    deletedFile: boolean;
  }> {
    const statementId = importLogId;
    // Get the statement
    const statement = await this.requestRepository.findOne({
      where: { id: statementId, userId },
    });

    if (!statement) {
      throw new NotFoundException('Statement not found');
    }

    let deletedTransactionsCount = 0;

    // Delete associated transactions if requested
    if (deleteTransactions) {
      deletedTransactionsCount = await this.transactionsService.removeStatementTransactions(
        userId,
        statementId,
      );
      this.logger.log(
        `Deleted ${deletedTransactionsCount} transactions for statement ${statementId}`,
      );
    }

    // Delete the stored file (S3 or local disk, depending on configuration)
    let deletedFile = false;
    if (statement.filePath) {
      try {
        await this.storageService.deleteFile(statement.filePath);
        deletedFile = true;
        this.logger.log(`Deleted file: ${statement.filePath}`);
      } catch (error) {
        this.logger.warn(`Failed to delete file ${statement.filePath}: ${error.message}`);
      }
    }

    statement.deletedAt = new Date();
    await this.requestRepository.save(statement);

    this.logger.log(
      `Deleted statement ${statementId} and ${deletedTransactionsCount} transactions`,
    );

    return {
      deletedStatement: true,
      deletedTransactionsCount,
      deletedFile,
    };
  }

  async getReviewQueue(
    userId: string,
    options?: { status?: DocumentReviewStatus; limit?: number; offset?: number },
  ) {
    const status = options?.status || DocumentReviewStatus.PENDING;
    return this.reviewRepository.find({
      where: { userId, status },
      relations: { request: true, response: true },
      order: { createdAt: 'DESC' },
      skip: options?.offset || 0,
      take: options?.limit || 50,
    });
  }

  async resolveReview(
    userId: string,
    reviewId: string,
    resolutionNotes?: string,
  ): Promise<DocumentProcessingReview> {
    const review = await this.reviewRepository.findOne({
      where: { id: reviewId },
      relations: { response: true },
    });

    if (!review) {
      throw new NotFoundException('Review task not found');
    }

    if (review.userId !== userId) {
      throw new ForbiddenException('You do not own this review');
    }

    review.status = DocumentReviewStatus.RESOLVED;
    review.resolutionNotes = resolutionNotes || null;
    review.resolvedByUserId = userId;
    review.resolvedAt = new Date();
    await this.reviewRepository.save(review);

    if (review.response) {
      review.response.reviewRequired = false;
      await this.responseRepository.save(review.response);
    }

    return review;
  }

  private buildDocumentSummary(
    extractedData: Record<string, unknown>,
    provider?: string,
    confidence?: number,
  ) {
    return {
      provider,
      confidence,
      merchantName: extractedData?.merchantName || extractedData?.vendor || null,
      total: extractedData?.total ?? extractedData?.amount ?? null,
      currency: extractedData?.currency || extractedData?.paymentCurrency || null,
      documentDate: extractedData?.date || extractedData?.transactionDate || null,
      accountNumber: extractedData?.accountNumberLast4 || null,
      items: extractedData?.items || [],
      source: extractedData?.source || 'document',
    };
  }

  private buildFieldProvenance(
    extractedData: Record<string, unknown>,
    provider?: string,
    confidence?: number,
  ) {
    const fields = ['merchantName', 'amount', 'date', 'category', 'total', 'paymentMethod'];
    const provenance: Record<string, { provider?: string; confidence?: number }> = {};
    fields.forEach((field) => {
      if (extractedData?.[field] !== undefined) {
        provenance[field] = { provider, confidence };
      }
    });
    return provenance;
  }

  private async queueReviewIfNeeded(
    request: DocumentProcessingRequest,
    response: DocumentProcessingResponse,
  ) {
    const reviewMeta = this.shouldQueueReview(response);

    if (!reviewMeta) {
      return;
    }

    response.reviewRequired = true;
    await this.responseRepository.save(response);

    const existing = await this.reviewRepository.findOne({
      where: {
        responseId: response.id,
        status: DocumentReviewStatus.PENDING,
      },
    });

    if (existing) {
      return;
    }

    const review = this.reviewRepository.create({
      requestId: request.id,
      responseId: response.id,
      userId: request.userId,
      reason: reviewMeta.reason,
      priority: reviewMeta.priority,
    });
    await this.reviewRepository.save(review);
  }

  private shouldQueueReview(response: DocumentProcessingResponse) {
    const confidence = Number(response.confidence ?? 0);
    const importedTransactionCount = Number(response.extractedData?.importedTransactionCount ?? 0);
    const parsedTransactions = Array.isArray(response.extractedData?.transactions)
      ? response.extractedData.transactions
      : [];
    const validationIssues = Array.isArray(response.responsePayload?.validationIssues)
      ? response.responsePayload.validationIssues
      : [];

    if (confidence < REVIEW_CONFIDENCE_THRESHOLD) {
      return { reason: 'low_confidence', priority: 'high' };
    }

    if (validationIssues.some((issue) => issue?.severity === 'error')) {
      return { reason: 'statement_validation_error', priority: 'high' };
    }

    if (parsedTransactions.length === 0) {
      return { reason: 'statement_no_transactions_extracted', priority: 'high' };
    }

    if (importedTransactionCount === 0) {
      return { reason: 'statement_no_transactions_imported', priority: 'medium' };
    }

    const missingFields = ESSENTIAL_DOCUMENT_FIELDS.filter(
      (field) =>
        response.extractedData?.[field] === null || response.extractedData?.[field] === undefined,
    );

    if (missingFields.length > 0) {
      return {
        reason: `missing_fields:${missingFields.join(',')}`,
        priority: 'medium',
      };
    }

    return null;
  }

  async createQueuedStatementRequest(
    userId: string,
    file: Express.Multer.File,
    dto: ProcessStatementWithPasswordDto,
  ): Promise<DocumentProcessingRequest> {
    if (!dto.accountId) {
      throw new BadRequestException('Statement upload requires an accountId');
    }

    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const account = await this.accountRepository.findOne({
      where: { id: dto.accountId, userId },
    });
    if (!account) {
      throw new NotFoundException('Account not found');
    }
    if (account.type === AccountType.CASH) {
      throw new BadRequestException(
        'Cash accounts have no bank statement to upload — statement processing is not available for this account type',
      );
    }

    const fileHash = await this.computeFileHash(file);
    await this.ensureUniqueDocument(userId, fileHash, false);

    // The queued job below reads the file from its multer temp path (fine - it runs within
    // moments of this call), but the DB row needs a reference that still resolves once someone
    // reprocesses this statement later, possibly after the app has restarted or redeployed and
    // that temp path is long gone.
    const storedFile = await this.storageService.storeUploadedFile(file, { folder: 'documents' });

    const provider = this.resolveStatementProvider(dto.processingMethod, dto.aiProvider);
    const request = this.requestRepository.create({
      userId,
      accountId: dto.accountId,
      fileName: `${Date.now()}-${path.basename(file.originalname)}`,
      originalFileName: file.originalname,
      filePath: storedFile.storageKey,
      fileSizeBytes: String(file.size),
      mimeType: file.mimetype,
      fileHash,
      provider,
      status: DocumentProcessingStatus.PENDING,
      subscriptionTier:
        (user as any).subscriptionTier /* TODO: join Subscription */ || SubscriptionTier.FREE,
      providerHistory: [provider],
      requestPayload: {
        processingMethod: dto.processingMethod || StatementProcessingMethod.AI,
        aiProvider: dto.aiProvider || null,
        rememberPassword: !!dto.rememberPassword,
        autoGeneratePasswords: dto.autoGeneratePasswords !== false,
        storeTrainingData: dto.storeTrainingData !== false,
        overrideWrongAccount: !!dto.overrideWrongAccount,
      },
    });

    return this.requestRepository.save(request);
  }

  private resolveStatementProvider(
    method?: StatementProcessingMethod,
    aiProvider?: DocumentProcessingProvider.OPENAI | DocumentProcessingProvider.GEMINI,
  ): DocumentProcessingProvider {
    if (
      method === StatementProcessingMethod.AI &&
      aiProvider === DocumentProcessingProvider.OPENAI
    ) {
      return DocumentProcessingProvider.OPENAI;
    }

    return method === StatementProcessingMethod.REGEX
      ? DocumentProcessingProvider.OCR_SPACE
      : DocumentProcessingProvider.GEMINI;
  }

  private mapProviderToStatementMethod(
    provider: DocumentProcessingProvider,
  ): StatementProcessingMethod {
    if (provider === DocumentProcessingProvider.OCR_SPACE) {
      return StatementProcessingMethod.REGEX;
    }
    if (
      provider === DocumentProcessingProvider.GEMINI ||
      provider === DocumentProcessingProvider.OPENAI
    ) {
      return StatementProcessingMethod.AI;
    }
    return StatementProcessingMethod.AUTO;
  }

  private getStatementProcessingMessage(
    validationIssues: Array<{ severity?: string; message?: string }> | undefined,
    importedTransactionCount: number,
    parsedTransactionCount: number,
  ): string | null {
    const issues = Array.isArray(validationIssues) ? validationIssues : [];
    const blockingIssue = issues.find(
      (issue) => issue.severity === 'error' && typeof issue.message === 'string',
    );

    if (blockingIssue?.message) {
      return blockingIssue.message;
    }

    if (parsedTransactionCount === 0) {
      return 'No transactions were extracted from the statement.';
    }

    if (importedTransactionCount === 0) {
      return 'No new transactions were imported from the statement.';
    }

    return null;
  }

  private sortResponsesNewestFirst(request: DocumentProcessingRequest): DocumentProcessingRequest {
    if (Array.isArray((request as any).responses)) {
      (request as any).responses = [...(request as any).responses].sort(
        (left, right) => right.createdAt.getTime() - left.createdAt.getTime(),
      );
    }

    return request;
  }

  private async getLatestResponseForRequest(
    requestId: string,
  ): Promise<DocumentProcessingResponse> {
    const response = await this.responseRepository.findOne({
      where: { requestId },
      order: { createdAt: 'DESC' },
    });

    if (!response) {
      throw new NotFoundException('Original response not found');
    }

    return response;
  }

  private computeFileHash(file: Express.Multer.File): Promise<string> {
    if (file.buffer) {
      return Promise.resolve(createHash('sha256').update(file.buffer).digest('hex'));
    }

    return new Promise((resolve, reject) => {
      const hash = createHash('sha256');
      const stream = fs.createReadStream(file.path);
      stream.on('data', (chunk) => hash.update(chunk));
      stream.on('error', reject);
      stream.on('end', () => resolve(hash.digest('hex')));
    });
  }

  private async ensureUniqueDocument(userId: string, fileHash: string, allowDuplicate?: boolean) {
    if (allowDuplicate || !fileHash) {
      return;
    }

    const existing = await this.requestRepository.findOne({
      where: { userId, fileHash },
      order: { createdAt: 'DESC' },
    });

    if (existing) {
      throw new BadRequestException('Duplicate document detected for this user');
    }
  }
}

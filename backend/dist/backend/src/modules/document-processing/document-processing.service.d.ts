import { Repository, DataSource } from 'typeorm';
import { DocumentProcessingRequest, DocumentProcessingProvider } from '@database/entities';
import { DocumentProcessingResponse } from '@database/entities/document-processing-response.entity';
import { DocumentProcessingReview } from '@database/entities/document-processing-review.entity';
import { DocumentReviewStatus } from '@database/entities/enums';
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
import { ProcessStatementWithPasswordDto, StatementProcessingMethod } from './dto/process-statement-with-password.dto';
import { StorageService } from '@common/storage/storage.service';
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
export declare class DocumentProcessingService {
    private requestRepository;
    private reviewRepository;
    private responseRepository;
    private userRepository;
    private trainingDataRepository;
    private accountRepository;
    private dataSource;
    private aiService;
    private geminiService;
    private ocrSpaceService;
    private readonly bankStatementParser;
    private readonly statementMetadataExtractor;
    private readonly accountMatchingService;
    private readonly transactionDocumentIngestionService;
    private readonly transactionsService;
    private readonly storageService;
    private readonly logger;
    constructor(requestRepository: Repository<any>, reviewRepository: Repository<any>, responseRepository: Repository<any>, userRepository: Repository<User>, trainingDataRepository: Repository<BankStatementTrainingData>, accountRepository: Repository<Account>, dataSource: DataSource, aiService: AiService, geminiService: GeminiService, ocrSpaceService: OcrSpaceService, bankStatementParser: BankStatementParserService, statementMetadataExtractor: StatementMetadataExtractorService, accountMatchingService: AccountMatchingService, transactionDocumentIngestionService: TransactionDocumentIngestionService, transactionsService: TransactionsService, storageService: StorageService);
    processDocument(dto: ProcessDocumentDto): Promise<{
        request: DocumentProcessingRequest;
        response: DocumentProcessingResponse;
    }>;
    reprocessDocument(dto: ReprocessDocumentDto): Promise<{
        original: DocumentProcessingResponse;
        new: DocumentProcessingResponse;
    }>;
    saveEditedData(dto: SaveEditedDataDto): Promise<DocumentProcessingResponse>;
    getProcessingHistory(userId: string, requestId: string): Promise<{
        original: DocumentProcessingRequest;
        attempts: Array<{
            request: DocumentProcessingRequest;
            response: DocumentProcessingResponse;
        }>;
    }>;
    mergeProviderResults(userId: string, responseIds: string[]): Promise<{
        merged: Record<string, unknown>;
        sources: Record<string, string>;
        confidence: number;
    }>;
    private processWithProvider;
    private processWithOpenAI;
    private determineProvider;
    private validateProviderPermissions;
    private calculateEditedFields;
    getUserHistory(userId: string, limit?: number, offset?: number, accountId?: string): Promise<DocumentProcessingRequest[]>;
    getRequest(userId: string, requestId: string): Promise<DocumentProcessingRequest>;
    processStatementWithPassword(userId: string, file: Express.Multer.File, dto: ProcessStatementWithPasswordDto, options?: StatementProcessingExecutionOptions): Promise<{
        request: DocumentProcessingRequest;
        response: DocumentProcessingResponse;
        parseResult: ParseResult;
        validationWarnings?: unknown[];
    }>;
    private storeTrainingDataWithMetadata;
    private syncTrainingDataCorrection;
    findMatchingAccountForEmail(userId: string, emailData: {
        accountNumber?: string;
        bankName?: string;
        keywords?: string[];
    }): Promise<{
        accountId: string;
        accountName: string;
        confidence: number;
        matchReason: string;
    } | null>;
    deleteStatement(userId: string, importLogId: string, deleteTransactions?: boolean): Promise<{
        deletedStatement: boolean;
        deletedTransactionsCount: number;
        deletedFile: boolean;
    }>;
    getReviewQueue(userId: string, options?: {
        status?: DocumentReviewStatus;
        limit?: number;
        offset?: number;
    }): Promise<any[]>;
    resolveReview(userId: string, reviewId: string, resolutionNotes?: string): Promise<DocumentProcessingReview>;
    private buildDocumentSummary;
    private buildFieldProvenance;
    private queueReviewIfNeeded;
    private shouldQueueReview;
    createQueuedStatementRequest(userId: string, file: Express.Multer.File, dto: ProcessStatementWithPasswordDto): Promise<DocumentProcessingRequest>;
    private resolveStatementProvider;
    private mapProviderToStatementMethod;
    private getStatementProcessingMessage;
    private sortResponsesNewestFirst;
    private getLatestResponseForRequest;
    private computeFileHash;
    private ensureUniqueDocument;
}
export {};

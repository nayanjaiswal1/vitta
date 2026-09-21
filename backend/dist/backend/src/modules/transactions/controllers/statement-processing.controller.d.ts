import { Queue } from 'bull';
import { TransactionsService } from '../transactions.service';
import { TransactionImportService } from '../transaction-import.service';
import { DocumentProcessingService, ProcessDocumentDto } from '../../document-processing/document-processing.service';
import { StorageService } from '@common/storage/storage.service';
import { ValidateAccountMatchDto } from '../dto/validate-account-match.dto';
export declare class StatementProcessingController {
    private readonly transactionsService;
    private readonly transactionImportService;
    private readonly documentProcessingService;
    private readonly storageService;
    private readonly processingQueue;
    constructor(transactionsService: TransactionsService, transactionImportService: TransactionImportService, documentProcessingService: DocumentProcessingService, storageService: StorageService, processingQueue: Queue);
    parseFile(userId: string, file: Express.Multer.File, dto: ProcessDocumentDto): Promise<{
        success: boolean;
        message: string;
        jobId: import("bull").JobId;
        status: string;
        fileName: string;
    }>;
    getParseJobStatus(jobId: string): Promise<{
        id: import("bull").JobId;
        status: import("bull").JobStatus | "stuck";
        progress: any;
        result: any;
        failedReason: string;
    }>;
    getParseHistory(userId: string, limit?: string, offset?: string): Promise<{
        success: boolean;
        data: import("../../../database/entities").DocumentProcessingRequest[];
    }>;
    confirmParsed(userId: string, dto: {
        accountId: string;
        extractedData: Record<string, any>;
        status?: 'pending' | 'confirmed';
    }): Promise<{
        success: boolean;
        transaction: import("../../../database/entities").Transaction;
        message: string;
    }>;
    validateAccountMatch(userId: string, dto: ValidateAccountMatchDto): Promise<import("../transaction-import.service").AccountValidationResult>;
}

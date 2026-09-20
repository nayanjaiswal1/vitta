import { Queue } from 'bull';
import { DocumentProcessingService } from './document-processing.service';
import { JobMonitorService } from '../job-monitor/job-monitor.service';
import { DocumentProcessingProvider } from '@database/entities';
import { ProcessStatementWithPasswordDto } from './dto/process-statement-with-password.dto';
import { StatementProcessingJobData } from './document-processing.processor';
export declare class DocumentProcessingController {
    private readonly documentProcessingService;
    private readonly jobMonitorService;
    private readonly statementQueue;
    private readonly logger;
    constructor(documentProcessingService: DocumentProcessingService, jobMonitorService: JobMonitorService, statementQueue: Queue<StatementProcessingJobData>);
    processDocument(userId: string, file: Express.Multer.File, body?: {
        provider?: DocumentProcessingProvider;
        allowDuplicate?: boolean;
    }): Promise<{
        success: boolean;
        data: {
            requestId: string;
            request: import("@database/entities").DocumentProcessingRequest;
            response: import("@database/entities").DocumentProcessingResponse;
        };
    }>;
    reprocessDocument(userId: string, requestId: string, body: {
        provider?: DocumentProcessingProvider;
        aiProvider?: DocumentProcessingProvider.OPENAI | DocumentProcessingProvider.GEMINI;
        processingMethod?: ProcessStatementWithPasswordDto['processingMethod'];
    }): Promise<{
        success: boolean;
        data: {
            comparison: {
                original: import("@database/entities").DocumentProcessingResponse;
                new: import("@database/entities").DocumentProcessingResponse;
            };
        };
    }>;
    saveEditedData(userId: string, responseId: string, editedData: Record<string, any>): Promise<{
        success: boolean;
        data: import("@database/entities").DocumentProcessingResponse;
    }>;
    getRetryHistory(userId: string, requestId: string): Promise<{
        success: boolean;
        data: {
            original: import("@database/entities").DocumentProcessingRequest;
            attempts: Array<{
                request: import("@database/entities").DocumentProcessingRequest;
                response: import("@database/entities").DocumentProcessingResponse;
            }>;
        };
    }>;
    mergeResults(userId: string, responseIds: string[]): Promise<{
        success: boolean;
        data: {
            merged: Record<string, unknown>;
            sources: Record<string, string>;
            confidence: number;
        };
    }>;
    getUserHistory(userId: string, limit?: string, offset?: string, accountId?: string): Promise<{
        success: boolean;
        data: import("@database/entities").DocumentProcessingRequest[];
    }>;
    getRequest(userId: string, requestId: string): Promise<{
        success: boolean;
        data: import("@database/entities").DocumentProcessingRequest;
    }>;
    processStatement(req: any, file: Express.Multer.File, dto: ProcessStatementWithPasswordDto): Promise<{
        success: boolean;
        message: string;
        jobId: import("bull").JobId;
        requestId: string;
        status: string;
        fileName: string;
    }>;
    getJobStatus(userId: string, jobId: string): Promise<{
        id: import("bull").JobId;
        status: "stuck" | import("bull").JobStatus;
        progress: any;
        result: any;
        failedReason: string;
        data: {
            fileName: string;
            userId: string;
        };
    }>;
    findMatchingAccountForEmail(req: any, body: {
        accountNumber?: string;
        bankName?: string;
        keywords?: string[];
    }): Promise<{
        accountId: string;
        accountName: string;
        confidence: number;
        matchReason: string;
    }>;
    deleteStatement(userId: string, importLogId: string, deleteTransactions?: string): Promise<{
        success: boolean;
        data: {
            deletedStatement: boolean;
            deletedTransactionsCount: number;
            deletedFile: boolean;
        };
    }>;
    getReviewQueue(userId: string, status?: string, limit?: string, offset?: string): Promise<{
        success: boolean;
        data: any[];
    }>;
    resolveReview(userId: string, reviewId: string, resolutionNotes?: string): Promise<{
        success: boolean;
        data: import("@database/entities").DocumentProcessingReview;
    }>;
}

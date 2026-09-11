import { Job } from 'bull';
import { DocumentProcessingService } from './document-processing.service';
import { JobMonitorService } from '../job-monitor/job-monitor.service';
import { ProcessStatementWithPasswordDto } from './dto/process-statement-with-password.dto';
export interface StatementProcessingJobData {
    requestId?: string;
    userId: string;
    filePath: string;
    fileName: string;
    fileSize: number;
    mimeType: string;
    dto: ProcessStatementWithPasswordDto;
}
export interface DocumentProcessingJobData {
    requestId?: string;
    userId: string;
    filePath: string;
    fileName: string;
    fileSize: number;
    mimeType: string;
    accountId?: string;
    provider?: string;
}
export declare class DocumentProcessingProcessor {
    private readonly documentProcessingService;
    private readonly jobMonitorService;
    private readonly logger;
    constructor(documentProcessingService: DocumentProcessingService, jobMonitorService: JobMonitorService);
    handleStatementProcessing(job: Job<StatementProcessingJobData>): Promise<{
        success: boolean;
        result: {
            request: import("@database/entities").DocumentProcessingRequest;
            response: import("@database/entities").DocumentProcessingResponse;
            parseResult: import("./document-processing.service").ParseResult;
            validationWarnings?: unknown[];
        };
        processingTimeMs: number;
    }>;
    handleDocumentProcessing(job: Job<DocumentProcessingJobData>): Promise<{
        success: boolean;
        extractedData: Record<string, unknown>;
        requestId: string;
        responseId: string;
        provider: import("@database/entities").DocumentProcessingProvider;
        confidence: number;
        processingTimeMs: number;
    }>;
    onActive(job: Job<StatementProcessingJobData | DocumentProcessingJobData>): void;
    onCompleted(job: Job<StatementProcessingJobData | DocumentProcessingJobData>, _result: any): void;
    onFailed(job: Job<StatementProcessingJobData | DocumentProcessingJobData>, error: Error): void;
}

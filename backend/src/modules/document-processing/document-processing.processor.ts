import { Processor, Process, OnQueueActive, OnQueueCompleted, OnQueueFailed } from '@nestjs/bull';
import { Job } from 'bull';
import { Logger } from '@nestjs/common';
import { DocumentProcessingService } from './document-processing.service';
import { JobMonitorService } from '../job-monitor/job-monitor.service';
import { JobStatus } from '@database/entities';
import { ProcessStatementWithPasswordDto } from './dto/process-statement-with-password.dto';
import { dirname } from 'path';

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

@Processor('statement-processing')
export class DocumentProcessingProcessor {
  private readonly logger = new Logger(DocumentProcessingProcessor.name);

  constructor(
    private readonly documentProcessingService: DocumentProcessingService,
    private readonly jobMonitorService: JobMonitorService,
  ) {}

  @Process('process-statement')
  async handleStatementProcessing(job: Job<StatementProcessingJobData>) {
    this.logger.log(
      `[Job ${job.id}] Processing statement: ${job.data.fileName} for user ${job.data.userId}`,
    );

    const startTime = Date.now();

    try {
      const file: Express.Multer.File = {
        fieldname: 'file',
        originalname: job.data.fileName,
        encoding: '7bit',
        mimetype: job.data.mimeType,
        size: job.data.fileSize,
        path: job.data.filePath,
        filename: job.data.fileName,
        destination: dirname(job.data.filePath),
        buffer: null,
        stream: null,
      } as Express.Multer.File;

      const result = await this.documentProcessingService.processStatementWithPassword(
        job.data.userId,
        file,
        job.data.dto,
        {
          requestId: job.data.requestId,
        },
      );

      const processingTime = Date.now() - startTime;
      this.logger.log(
        `[Job ${job.id}] ✅ Statement processed successfully in ${processingTime}ms. ` +
          `Transactions: ${result.parseResult?.transactions?.length || 0}, ` +
          `Confidence: ${result.parseResult?.confidence}%`,
      );

      await job.progress(100);

      return {
        success: true,
        result,
        processingTimeMs: processingTime,
      };
    } catch (error) {
      const processingTime = Date.now() - startTime;
      this.logger.error(
        `[Job ${job.id}] ❌ Statement processing failed after ${processingTime}ms: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  @Process('process-document')
  async handleDocumentProcessing(job: Job<DocumentProcessingJobData>) {
    this.logger.log(
      `[Job ${job.id}] Processing document: ${job.data.fileName} for user ${job.data.userId}`,
    );

    const startTime = Date.now();

    try {
      const file: Express.Multer.File = {
        fieldname: 'file',
        originalname: job.data.fileName,
        encoding: '7bit',
        mimetype: job.data.mimeType,
        size: job.data.fileSize,
        path: job.data.filePath,
        filename: job.data.fileName,
        destination: dirname(job.data.filePath),
        buffer: null,
        stream: null,
      } as Express.Multer.File;

      const result = await this.documentProcessingService.processDocument({
        userId: job.data.userId,
        file,
        accountId: job.data.accountId,
        provider: job.data.provider as any,
      });

      const processingTime = Date.now() - startTime;
      this.logger.log(
        `[Job ${job.id}] ✅ Document processed successfully in ${processingTime}ms. ` +
          `Provider: ${result.response.provider}`,
      );

      await job.progress(100);

      return {
        success: true,
        extractedData: result.response.extractedData,
        requestId: result.request.id,
        responseId: result.response.id,
        provider: result.response.provider,
        confidence: result.response.confidence,
        processingTimeMs: processingTime,
      };
    } catch (error) {
      const processingTime = Date.now() - startTime;
      this.logger.error(
        `[Job ${job.id}] ❌ Document processing failed after ${processingTime}ms: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  @OnQueueActive()
  onActive(job: Job<StatementProcessingJobData | DocumentProcessingJobData>) {
    this.logger.log(`[Job ${job.id}] Started processing: ${job.data.fileName}`);
    if (job.name === 'process-statement') {
      void this.jobMonitorService.updateJobStatus(String(job.id), JobStatus.ACTIVE);
    }
  }

  @OnQueueCompleted()
  onCompleted(job: Job<StatementProcessingJobData | DocumentProcessingJobData>, _result: any) {
    this.logger.log(`[Job ${job.id}] Completed processing: ${job.data.fileName}`);
    if (job.name === 'process-statement') {
      void this.jobMonitorService.updateJobStatus(String(job.id), JobStatus.COMPLETED);
    }
  }

  @OnQueueFailed()
  onFailed(job: Job<StatementProcessingJobData | DocumentProcessingJobData>, error: Error) {
    this.logger.error(
      `[Job ${job.id}] ❌ Failed processing: ${job.data.fileName}. Error: ${error.message}`,
    );
    if (job.name === 'process-statement') {
      void this.jobMonitorService.updateJobStatus(String(job.id), JobStatus.FAILED, error.message);
    }
  }
}

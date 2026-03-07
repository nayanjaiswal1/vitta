import { Processor, Process, OnQueueActive, OnQueueCompleted, OnQueueFailed } from '@nestjs/bull';
import { Job } from 'bull';
import { Logger } from '@nestjs/common';
import { DocumentProcessingService } from './document-processing.service';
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

@Processor('statement-processing')
export class DocumentProcessingProcessor {
  private readonly logger = new Logger(DocumentProcessingProcessor.name);

  constructor(private readonly documentProcessingService: DocumentProcessingService) {}

  @Process('process-statement')
  async handleStatementProcessing(job: Job<StatementProcessingJobData>) {
    this.logger.log(
      `[Job ${job.id}] Processing statement: ${job.data.fileName} for user ${job.data.userId}`,
    );

    const startTime = Date.now();

    try {
      // Create a mock Express.Multer.File from the saved file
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

      // Process the statement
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

      // Update job progress to 100%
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

  @OnQueueActive()
  onActive(job: Job<StatementProcessingJobData>) {
    this.logger.log(`[Job ${job.id}] Started processing statement: ${job.data.fileName}`);
  }

  @OnQueueCompleted()
  onCompleted(
    job: Job<StatementProcessingJobData>,
    result: { result?: { parseResult?: { transactions?: unknown[] } } },
  ) {
    this.logger.log(
      `[Job ${job.id}] ✅ Completed processing statement: ${job.data.fileName}. ` +
        `Transactions extracted: ${result.result?.parseResult?.transactions?.length || 0}`,
    );
  }

  @OnQueueFailed()
  onFailed(job: Job<StatementProcessingJobData>, error: Error) {
    this.logger.error(
      `[Job ${job.id}] ❌ Failed processing statement: ${job.data.fileName}. Error: ${error.message}`,
    );
  }
}

import {
  Controller,
  Post,
  Get,
  Patch,
  Delete,
  Param,
  Body,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  HttpCode,
  HttpStatus,
  Query,
  Req,
  BadRequestException,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bull';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { CurrentUser as GetUser } from '@common/decorators/current-user.decorator';
import { DocumentProcessingService } from './document-processing.service';
import { JobMonitorService } from '../job-monitor/job-monitor.service';
import { DocumentProcessingProvider, JobKind } from '@database/entities';
import { ProcessStatementWithPasswordDto } from './dto/process-statement-with-password.dto';
import { ApiOperation, ApiResponse, ApiConsumes, ApiBody } from '@nestjs/swagger';
import { diskStorage } from 'multer';
import { basename, extname } from 'path';
import { StatementProcessingJobData } from './document-processing.processor';

@Controller('document-processing')
@UseGuards(JwtAuthGuard)
export class DocumentProcessingController {
  private readonly logger = new Logger(DocumentProcessingController.name);

  constructor(
    private readonly documentProcessingService: DocumentProcessingService,
    private readonly jobMonitorService: JobMonitorService,
    @InjectQueue('statement-processing')
    private readonly statementQueue: Queue<StatementProcessingJobData>,
  ) {}

  /**
   * Upload and process document
   * POST /api/document-processing/process
   */
  @Post('process')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: './uploads/documents',
        filename: (_req, file, cb) => {
          const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
          cb(null, `${uniqueSuffix}${extname(file.originalname)}`);
        },
      }),
      limits: {
        fileSize: 10 * 1024 * 1024, // 10MB limit
      },
      fileFilter: (_req, file, cb) => {
        // Accept images and PDFs
        const allowedMimes = [
          'image/jpeg',
          'image/jpg',
          'image/png',
          'image/gif',
          'image/webp',
          'application/pdf',
        ];
        if (allowedMimes.includes(file.mimetype)) {
          cb(null, true);
        } else {
          cb(new Error('Invalid file type. Only images and PDFs are allowed.'), false);
        }
      },
    }),
  )
  async processDocument(
    @GetUser('id') userId: string,
    @UploadedFile() file: Express.Multer.File,
    @Body() body?: { provider?: DocumentProcessingProvider; allowDuplicate?: boolean },
  ) {
    if (!file) {
      throw new Error('No file uploaded');
    }

    const result = await this.documentProcessingService.processDocument({
      userId,
      file,
      provider: body?.provider,
      allowDuplicate: body?.allowDuplicate,
    });

    return {
      success: true,
      data: {
        requestId: result.request.id,
        request: result.request,
        response: result.response,
      },
    };
  }

  /**
   * Reprocess document with different provider
   * POST /api/document-processing/:id/reprocess
   */
  @Post(':id/reprocess')
  @HttpCode(HttpStatus.OK)
  async reprocessDocument(
    @GetUser('id') userId: string,
    @Param('id') requestId: string,
    @Body()
    body: {
      provider?: DocumentProcessingProvider;
      aiProvider?: DocumentProcessingProvider.OPENAI | DocumentProcessingProvider.GEMINI;
      processingMethod?: ProcessStatementWithPasswordDto['processingMethod'];
    },
  ) {
    if (!body.provider && !body.aiProvider && !body.processingMethod) {
      throw new BadRequestException('provider, aiProvider, or processingMethod is required');
    }

    const result = await this.documentProcessingService.reprocessDocument({
      userId,
      originalRequestId: requestId,
      newProvider: body.provider,
      processingMethod: body.processingMethod,
      aiProvider: body.aiProvider,
    });

    return {
      success: true,
      data: {
        comparison: {
          original: result.original,
          new: result.new,
        },
      },
    };
  }

  /**
   * Save user-edited data
   * PATCH /api/document-processing/response/:id/edit
   */
  @Patch('response/:id/edit')
  @HttpCode(HttpStatus.OK)
  async saveEditedData(
    @GetUser('id') userId: string,
    @Param('id') responseId: string,
    @Body('editedData') editedData: Record<string, any>,
  ) {
    if (!editedData) {
      throw new Error('Edited data is required');
    }

    const response = await this.documentProcessingService.saveEditedData({
      userId,
      responseId,
      editedData,
    });

    return {
      success: true,
      data: response,
    };
  }

  /**
   * Get retry history for a request
   * GET /api/document-processing/:id/retry-history
   */
  @Get(':id/retry-history')
  async getRetryHistory(@GetUser('id') userId: string, @Param('id') requestId: string) {
    const history = await this.documentProcessingService.getProcessingHistory(userId, requestId);

    return {
      success: true,
      data: history,
    };
  }

  /**
   * Merge results from multiple providers
   * POST /api/document-processing/merge
   */
  @Post('merge')
  @HttpCode(HttpStatus.OK)
  async mergeResults(@GetUser('id') userId: string, @Body('responseIds') responseIds: string[]) {
    if (!responseIds || responseIds.length < 2) {
      throw new Error('At least 2 response IDs are required for merging');
    }

    const merged = await this.documentProcessingService.mergeProviderResults(userId, responseIds);

    return {
      success: true,
      data: merged,
    };
  }

  /**
   * Get user's processing history
   * GET /api/document-processing/history
   */
  @Get('history')
  async getUserHistory(
    @GetUser('id') userId: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
    @Query('accountId') accountId?: string,
  ) {
    const requests = await this.documentProcessingService.getUserHistory(
      userId,
      limit ? parseInt(limit, 10) : 50,
      offset ? parseInt(offset, 10) : 0,
      accountId,
    );

    return {
      success: true,
      data: requests,
    };
  }

  /**
   * Get specific processing request
   * GET /api/document-processing/:id
   */
  @Get(':id')
  async getRequest(@GetUser('id') userId: string, @Param('id') requestId: string) {
    const request = await this.documentProcessingService.getRequest(userId, requestId);

    return {
      success: true,
      data: request,
    };
  }

  /**
   * Process bank statement with password support and metadata extraction
   * POST /api/document-processing/process-statement
   */
  @Post('process-statement')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: './uploads',
        filename: (_req, file, cb) => {
          const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
          // Strip any path components from the client-supplied filename to
          // prevent path traversal outside the upload directory.
          const safeName = basename(file.originalname);
          cb(null, uniqueSuffix + '-' + safeName);
        },
      }),
      limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
      fileFilter: (_req, file, cb) => {
        if (file.mimetype === 'application/pdf') {
          cb(null, true);
        } else {
          cb(new Error('Only PDF files are allowed'), false);
        }
      },
    }),
  )
  @ApiOperation({
    summary: 'Process bank statement PDF with password support and metadata extraction',
    description: `
      Upload and process a bank statement PDF with the following features:
      - Auto-detect password protection
      - Attempt common passwords (name, DOB combinations)
      - Prompt for password if auto-unlock fails
      - Remember password for future uploads
      - Hybrid parsing (regex first, AI fallback)
      - Extract 50+ metadata fields
      - Validate account matching
      - Store training data for ML
    `,
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: {
        file: {
          type: 'string',
          format: 'binary',
          description: 'Bank statement PDF file (max 10MB)',
        },
        passwordHash: {
          type: 'string',
          description: 'Password for password-protected PDF',
          example: 'JohnDoe1990',
        },
        rememberPassword: {
          type: 'boolean',
          description: 'Save password for future uploads on this account',
          default: false,
        },
        accountId: {
          type: 'string',
          format: 'uuid',
          description: 'Account ID to associate with this statement',
          example: '550e8400-e29b-41d4-a716-446655440000',
        },
        autoGeneratePasswords: {
          type: 'boolean',
          description: 'Auto-generate passwords from user data (name, DOB)',
          default: true,
        },
        processingMethod: {
          type: 'string',
          enum: ['auto', 'regex', 'ai'],
          description: 'Processing method: auto (default), regex-only, or ai-only',
          default: 'auto',
        },
        storeTrainingData: {
          type: 'boolean',
          description: 'Store extraction data for future model training',
          default: true,
        },
        passwordHints: {
          type: 'array',
          items: { type: 'string' },
          description: 'Additional password hints to try',
          example: ['MyBank123', 'Password@2024'],
        },
        overrideWrongAccount: {
          type: 'boolean',
          description:
            'Proceed even when the uploaded statement appears to belong to another account',
          default: false,
        },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Statement processed successfully',
    schema: {
      type: 'object',
      properties: {
        request: { type: 'object', description: 'Document processing request details' },
        response: { type: 'object', description: 'Processing response with extracted data' },
        parseResult: {
          type: 'object',
          properties: {
            transactions: { type: 'array', description: 'Extracted transactions' },
            accountNumber: { type: 'string', description: 'Masked account number' },
            bankName: { type: 'string', description: 'Bank name' },
            openingBalance: { type: 'number' },
            closingBalance: { type: 'number' },
            statementPeriod: {
              type: 'object',
              properties: { from: { type: 'string' }, to: { type: 'string' } },
            },
            confidence: { type: 'number', description: 'Extraction confidence (0-100)' },
            method: { type: 'string', enum: ['regex', 'ai', 'hybrid'] },
          },
        },
        validationWarnings: {
          type: 'array',
          description: 'Account validation warnings (if any)',
          items: {
            type: 'object',
            properties: {
              severity: { type: 'string', enum: ['info', 'warning', 'error'] },
              message: { type: 'string' },
              suggestedAccountId: { type: 'string' },
            },
          },
        },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Password required, invalid password, or wrong account',
    schema: {
      type: 'object',
      properties: {
        error: {
          type: 'string',
          enum: ['PASSWORD_REQUIRED', 'INVALID_PASSWORD', 'WRONG_ACCOUNT'],
        },
        message: { type: 'string' },
        isPasswordProtected: { type: 'boolean' },
        attemptsCount: { type: 'number' },
        suggestedAccountId: { type: 'string' },
        suggestedAccountName: { type: 'string' },
        confidence: { type: 'number' },
        allowOverride: { type: 'boolean' },
      },
    },
  })
  async processStatement(
    @Req() req: any,
    @UploadedFile() file: Express.Multer.File,
    @Body() dto: ProcessStatementWithPasswordDto,
  ) {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }

    const userId = req.user.id;

    // Transform string booleans from FormData to actual booleans
    const toBool = (v: unknown) => (typeof v === 'string' ? v === 'true' : v);
    dto.rememberPassword = toBool(dto.rememberPassword) as any;
    dto.autoGeneratePasswords = toBool(dto.autoGeneratePasswords) as any;
    dto.storeTrainingData = toBool(dto.storeTrainingData) as any;
    dto.overrideWrongAccount = toBool(dto.overrideWrongAccount) as any;

    this.logger.log(
      `[processStatement] Queueing statement: ${file.originalname} for user ${userId}, ` +
        `accountId: ${dto.accountId || 'none'}, method: ${dto.processingMethod || 'auto'}, ` +
        `password provided: ${dto.password ? 'YES' : 'NO'} (length=${dto.password?.length || 0}), ` +
        `autoGen: ${dto.autoGeneratePasswords}, rememberPassword: ${dto.rememberPassword}`,
    );

    this.logger.debug(`[processStatement] Full DTO: ${JSON.stringify(dto)}`);

    const queuedRequest = await this.documentProcessingService.createQueuedStatementRequest(
      userId,
      file,
      dto,
    );

    // Create the trackable job row first so its id can be reused as the Bull job id —
    // that's what lets the admin Jobs page's retry/cancel find the matching Bull job.
    const monitorJob = await this.jobMonitorService.createJob(JobKind.DOCUMENT_PROCESSING, userId, {
      fileName: file.originalname,
      requestId: queuedRequest.id,
    });

    // Queue the job for background processing
    const job = await this.statementQueue.add(
      'process-statement',
      {
        requestId: queuedRequest.id,
        userId,
        filePath: file.path,
        fileName: file.originalname,
        fileSize: file.size,
        mimeType: file.mimetype,
        dto,
      },
      { jobId: monitorJob.id },
    );

    this.logger.log(`[processStatement] ✅ Statement queued successfully. Job ID: ${job.id}`);

    // Return job details immediately
    return {
      success: true,
      message: 'Statement processing started',
      jobId: job.id,
      requestId: queuedRequest.id,
      status: 'queued',
      fileName: file.originalname,
      // Frontend can poll /api/document-processing/job/:jobId for status
    };
  }

  /**
   * Get job status
   * GET /api/document-processing/job/:jobId
   */
  @Get('job/:jobId')
  @ApiOperation({ summary: 'Get statement processing job status' })
  @ApiResponse({
    status: 200,
    description: 'Job status retrieved',
    schema: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        status: { type: 'string', enum: ['waiting', 'active', 'completed', 'failed'] },
        progress: { type: 'number' },
        result: { type: 'object' },
        failedReason: { type: 'string' },
      },
    },
  })
  async getJobStatus(@GetUser('id') userId: string, @Param('jobId') jobId: string) {
    const job = await this.statementQueue.getJob(jobId);

    if (!job) {
      throw new BadRequestException('Job not found');
    }

    // Ownership check: do not leak another user's job result. Respond as if the
    // job does not exist so we don't disclose its existence.
    if (job.data?.userId !== userId) {
      throw new NotFoundException('Job not found');
    }

    const state = await job.getState();
    const progress = job.progress();
    const result = job.returnvalue;
    const failedReason = job.failedReason;

    return {
      id: job.id,
      status: state,
      progress,
      result,
      failedReason,
      data: {
        fileName: job.data.fileName,
        userId: job.data.userId,
      },
    };
  }

  /**
   * Find matching account for email expense
   * Used by email parsing service to auto-assign expenses
   * POST /api/document-processing/find-matching-account
   */
  @Post('find-matching-account')
  @ApiOperation({
    summary: 'Find best matching account for email expense',
    description: 'Used to automatically match email expenses to correct accounts',
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        accountNumber: { type: 'string', example: '****1234' },
        bankName: { type: 'string', example: 'HDFC Bank' },
        keywords: { type: 'array', items: { type: 'string' }, example: ['hdfc', 'savings'] },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Matching account found',
    schema: {
      type: 'object',
      properties: {
        accountId: { type: 'string' },
        accountName: { type: 'string' },
        confidence: { type: 'number', description: 'Match confidence (0-100)' },
        matchReason: { type: 'string', description: 'Why this account matched' },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'No matching account found (confidence < 70%)',
    schema: { type: 'null' },
  })
  async findMatchingAccountForEmail(
    @Req() req: any,
    @Body()
    body: {
      accountNumber?: string;
      bankName?: string;
      keywords?: string[];
    },
  ) {
    const userId = req.user.id;

    return await this.documentProcessingService.findMatchingAccountForEmail(userId, body);
  }

  /**
   * Delete a statement and optionally its associated transactions
   * DELETE /api/document-processing/:id
   */
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Delete a statement',
    description: 'Delete a statement and optionally remove all associated transactions',
  })
  @ApiResponse({
    status: 200,
    description: 'Statement deleted successfully',
  })
  async deleteStatement(
    @GetUser('id') userId: string,
    @Param('id') importLogId: string,
    @Query('deleteTransactions') deleteTransactions?: string,
  ) {
    const result = await this.documentProcessingService.deleteStatement(
      userId,
      importLogId,
      deleteTransactions === 'true',
    );

    return {
      success: true,
      data: result,
    };
  }

  @Get('review-queue')
  async getReviewQueue(
    @GetUser('id') userId: string,
    @Query('status') status?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    const queue = await this.documentProcessingService.getReviewQueue(userId, {
      status: status as any,
      limit: limit ? parseInt(limit, 10) : undefined,
      offset: offset ? parseInt(offset, 10) : undefined,
    });

    return {
      success: true,
      data: queue,
    };
  }

  @Patch('review/:id/resolve')
  async resolveReview(
    @GetUser('id') userId: string,
    @Param('id') reviewId: string,
    @Body('resolutionNotes') resolutionNotes?: string,
  ) {
    const resolved = await this.documentProcessingService.resolveReview(
      userId,
      reviewId,
      resolutionNotes,
    );

    return {
      success: true,
      data: resolved,
    };
  }
}

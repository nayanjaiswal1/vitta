import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
  BadRequestException,
  UseInterceptors,
  UploadedFile,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bull';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { TransactionsService } from '../transactions.service';
import { TransactionImportService } from '../transaction-import.service';
import {
  DocumentProcessingService,
  ProcessDocumentDto,
} from '../../document-processing/document-processing.service';
import { StorageService } from '@common/storage/storage.service';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { CreateTransactionDto, TransactionType, TransactionStatus } from '../dto/transaction.dto';
import { ValidateAccountMatchDto } from '../dto/validate-account-match.dto';

@ApiTags('Statement Processing')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('transactions')
export class StatementProcessingController {
  constructor(
    private readonly transactionsService: TransactionsService,
    private readonly transactionImportService: TransactionImportService,
    @Inject(forwardRef(() => DocumentProcessingService))
    private readonly documentProcessingService: DocumentProcessingService,
    private readonly storageService: StorageService,
    @InjectQueue('statement-processing')
    private readonly processingQueue: Queue,
  ) {}

  @Post('parse-file')
  @UseInterceptors(FileInterceptor('file'))
  @ApiOperation({ summary: 'Parse invoice/receipt file and extract transaction data' })
  async parseFile(
    @CurrentUser('id') userId: string,
    @UploadedFile() file: Express.Multer.File,
    @Body() dto: ProcessDocumentDto,
  ) {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }

    const allowedMimeTypes = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'];
    if (!allowedMimeTypes.includes(file.mimetype)) {
      throw new BadRequestException('Invalid file type. Only JPG, PNG, and PDF files are allowed.');
    }

    const maxSize = 10 * 1024 * 1024;
    if (file.size > maxSize) {
      throw new BadRequestException('File size exceeds 10MB limit');
    }

    const storedFile = await this.storageService.storeUploadedFile(file, {
      folder: 'transactions',
    });

    const job = await this.processingQueue.add('process-document', {
      userId,
      filePath: storedFile.filePath,
      fileName: file.originalname,
      fileSize: file.size,
      mimeType: file.mimetype,
      accountId: dto.accountId,
      provider: dto.provider,
    });

    return {
      success: true,
      message: 'Document processing started',
      jobId: job.id,
      status: 'queued',
      fileName: file.originalname,
    };
  }

  @Get('parse-file/job/:jobId')
  @ApiOperation({ summary: 'Get document processing job status' })
  async getParseJobStatus(@Param('jobId') jobId: string) {
    const job = await this.processingQueue.getJob(jobId);

    if (!job) {
      throw new BadRequestException('Job not found');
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
    };
  }

  @Get('parse-file/history')
  @ApiOperation({ summary: 'Get document processing history' })
  async getParseHistory(
    @CurrentUser('id') userId: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    const requests = await this.documentProcessingService.getUserHistory(
      userId,
      limit ? parseInt(limit) : 20,
      offset ? parseInt(offset) : 0,
    );

    const documentRequests = requests.filter(
      (r) =>
        r.mimeType === 'image/jpeg' ||
        r.mimeType === 'image/jpg' ||
        r.mimeType === 'image/png' ||
        r.mimeType === 'application/pdf',
    );

    return {
      success: true,
      data: documentRequests,
    };
  }

  @Post('confirm-parsed')
  @ApiOperation({ summary: 'Confirm and save parsed document data as a transaction' })
  async confirmParsed(
    @CurrentUser('id') userId: string,
    @Body()
    dto: {
      accountId: string;
      extractedData: Record<string, any>;
      status?: 'pending' | 'confirmed';
    },
  ) {
    const { accountId, extractedData, status = 'confirmed' } = dto;

    // Check if there are multiple items (line items from invoice)
    const items = extractedData.items || extractedData.lineItems;
    let totalAmount = Math.abs(extractedData.amount);
    let lineItems: any[] = [];

    if (Array.isArray(items) && items.length > 0) {
      // Calculate total from line items
      totalAmount = items.reduce(
        (sum: number, item: any) => sum + Math.abs(Number(item.amount) || 0),
        0,
      );
      lineItems = items.map((item: any) => ({
        categoryId: item.categoryId,
        description: item.description || item.name,
        amount: Math.abs(item.amount),
      }));
    }

    const createDto: CreateTransactionDto = {
      type: extractedData.type === 'income' ? TransactionType.INCOME : TransactionType.EXPENSE,
      amount: totalAmount,
      description: extractedData.description || extractedData.merchantName || 'Document import',
      date: extractedData.date ? new Date(extractedData.date) : new Date(),
      accountId,
      categoryId: extractedData.categoryId || undefined,
      notes: extractedData.merchantName ? `Merchant: ${extractedData.merchantName}` : undefined,
      status: status === 'pending' ? TransactionStatus.PENDING_REVIEW : TransactionStatus.CONFIRMED,
    };

    // Add line items if present
    if (lineItems.length > 0) {
      (createDto as any).lineItems = lineItems;
    }

    const transaction = await this.transactionsService.create(userId, createDto);

    return {
      success: true,
      transaction,
      message:
        status === 'pending'
          ? 'Transaction created with parsing pending - review required'
          : 'Transaction created successfully from document',
    };
  }

  @Post('validate-account-match')
  @ApiOperation({ summary: 'Validate if parsed statement matches target account' })
  async validateAccountMatch(
    @CurrentUser('id') userId: string,
    @Body() dto: ValidateAccountMatchDto,
  ) {
    return this.transactionImportService.validateAccountMatch(
      dto.accountId,
      dto.parsedAccountNumber,
      dto.parsedBankName,
      userId,
    );
  }
}

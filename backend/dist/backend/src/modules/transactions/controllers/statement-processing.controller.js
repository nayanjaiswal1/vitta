"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.StatementProcessingController = void 0;
const common_1 = require("@nestjs/common");
const platform_express_1 = require("@nestjs/platform-express");
const bull_1 = require("@nestjs/bull");
const swagger_1 = require("@nestjs/swagger");
const transactions_service_1 = require("../transactions.service");
const transaction_import_service_1 = require("../transaction-import.service");
const document_processing_service_1 = require("../../document-processing/document-processing.service");
const storage_service_1 = require("../../../common/storage/storage.service");
const jwt_auth_guard_1 = require("../../../common/guards/jwt-auth.guard");
const current_user_decorator_1 = require("../../../common/decorators/current-user.decorator");
const transaction_dto_1 = require("../dto/transaction.dto");
const validate_account_match_dto_1 = require("../dto/validate-account-match.dto");
let StatementProcessingController = class StatementProcessingController {
    constructor(transactionsService, transactionImportService, documentProcessingService, storageService, processingQueue) {
        this.transactionsService = transactionsService;
        this.transactionImportService = transactionImportService;
        this.documentProcessingService = documentProcessingService;
        this.storageService = storageService;
        this.processingQueue = processingQueue;
    }
    async parseFile(userId, file, dto) {
        if (!file) {
            throw new common_1.BadRequestException('No file uploaded');
        }
        const allowedMimeTypes = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'];
        if (!allowedMimeTypes.includes(file.mimetype)) {
            throw new common_1.BadRequestException('Invalid file type. Only JPG, PNG, and PDF files are allowed.');
        }
        const maxSize = 10 * 1024 * 1024;
        if (file.size > maxSize) {
            throw new common_1.BadRequestException('File size exceeds 10MB limit');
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
    async getParseJobStatus(jobId) {
        const job = await this.processingQueue.getJob(jobId);
        if (!job) {
            throw new common_1.BadRequestException('Job not found');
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
    async getParseHistory(userId, limit, offset) {
        const requests = await this.documentProcessingService.getUserHistory(userId, limit ? parseInt(limit) : 20, offset ? parseInt(offset) : 0);
        const documentRequests = requests.filter((r) => r.mimeType === 'image/jpeg' ||
            r.mimeType === 'image/jpg' ||
            r.mimeType === 'image/png' ||
            r.mimeType === 'application/pdf');
        return {
            success: true,
            data: documentRequests,
        };
    }
    async confirmParsed(userId, dto) {
        const { accountId, extractedData, status = 'confirmed' } = dto;
        const items = extractedData.items || extractedData.lineItems;
        let totalAmount = Math.abs(extractedData.amount);
        let lineItems = [];
        if (Array.isArray(items) && items.length > 0) {
            totalAmount = items.reduce((sum, item) => sum + Math.abs(Number(item.amount) || 0), 0);
            lineItems = items.map((item) => ({
                categoryId: item.categoryId,
                description: item.description || item.name,
                amount: Math.abs(item.amount),
            }));
        }
        const createDto = {
            type: extractedData.type === 'income' ? transaction_dto_1.TransactionType.INCOME : transaction_dto_1.TransactionType.EXPENSE,
            amount: totalAmount,
            description: extractedData.description || extractedData.merchantName || 'Document import',
            date: extractedData.date ? new Date(extractedData.date) : new Date(),
            accountId,
            categoryId: extractedData.categoryId || undefined,
            notes: extractedData.merchantName ? `Merchant: ${extractedData.merchantName}` : undefined,
            status: status === 'pending' ? transaction_dto_1.TransactionStatus.PENDING_REVIEW : transaction_dto_1.TransactionStatus.CONFIRMED,
        };
        if (lineItems.length > 0) {
            createDto.lineItems = lineItems;
        }
        const transaction = await this.transactionsService.create(userId, createDto);
        return {
            success: true,
            transaction,
            message: status === 'pending'
                ? 'Transaction created with parsing pending - review required'
                : 'Transaction created successfully from document',
        };
    }
    async validateAccountMatch(userId, dto) {
        return this.transactionImportService.validateAccountMatch(dto.accountId, dto.parsedAccountNumber, dto.parsedBankName, userId);
    }
};
exports.StatementProcessingController = StatementProcessingController;
__decorate([
    (0, common_1.Post)('parse-file'),
    (0, common_1.UseInterceptors)((0, platform_express_1.FileInterceptor)('file')),
    (0, swagger_1.ApiOperation)({ summary: 'Parse invoice/receipt file and extract transaction data' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.UploadedFile)()),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, Object]),
    __metadata("design:returntype", Promise)
], StatementProcessingController.prototype, "parseFile", null);
__decorate([
    (0, common_1.Get)('parse-file/job/:jobId'),
    (0, swagger_1.ApiOperation)({ summary: 'Get document processing job status' }),
    __param(0, (0, common_1.Param)('jobId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], StatementProcessingController.prototype, "getParseJobStatus", null);
__decorate([
    (0, common_1.Get)('parse-file/history'),
    (0, swagger_1.ApiOperation)({ summary: 'Get document processing history' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Query)('limit')),
    __param(2, (0, common_1.Query)('offset')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String]),
    __metadata("design:returntype", Promise)
], StatementProcessingController.prototype, "getParseHistory", null);
__decorate([
    (0, common_1.Post)('confirm-parsed'),
    (0, swagger_1.ApiOperation)({ summary: 'Confirm and save parsed document data as a transaction' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], StatementProcessingController.prototype, "confirmParsed", null);
__decorate([
    (0, common_1.Post)('validate-account-match'),
    (0, swagger_1.ApiOperation)({ summary: 'Validate if parsed statement matches target account' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, validate_account_match_dto_1.ValidateAccountMatchDto]),
    __metadata("design:returntype", Promise)
], StatementProcessingController.prototype, "validateAccountMatch", null);
exports.StatementProcessingController = StatementProcessingController = __decorate([
    (0, swagger_1.ApiTags)('Statement Processing'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, common_1.Controller)('transactions'),
    __param(2, (0, common_1.Inject)((0, common_1.forwardRef)(() => document_processing_service_1.DocumentProcessingService))),
    __param(4, (0, bull_1.InjectQueue)('statement-processing')),
    __metadata("design:paramtypes", [transactions_service_1.TransactionsService,
        transaction_import_service_1.TransactionImportService,
        document_processing_service_1.DocumentProcessingService,
        storage_service_1.StorageService, Object])
], StatementProcessingController);
//# sourceMappingURL=statement-processing.controller.js.map
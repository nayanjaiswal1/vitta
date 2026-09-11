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
var DocumentProcessingController_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.DocumentProcessingController = void 0;
const common_1 = require("@nestjs/common");
const platform_express_1 = require("@nestjs/platform-express");
const bull_1 = require("@nestjs/bull");
const jwt_auth_guard_1 = require("../../common/guards/jwt-auth.guard");
const current_user_decorator_1 = require("../../common/decorators/current-user.decorator");
const document_processing_service_1 = require("./document-processing.service");
const job_monitor_service_1 = require("../job-monitor/job-monitor.service");
const entities_1 = require("../../database/entities");
const process_statement_with_password_dto_1 = require("./dto/process-statement-with-password.dto");
const swagger_1 = require("@nestjs/swagger");
const multer_1 = require("multer");
const path_1 = require("path");
let DocumentProcessingController = DocumentProcessingController_1 = class DocumentProcessingController {
    constructor(documentProcessingService, jobMonitorService, statementQueue) {
        this.documentProcessingService = documentProcessingService;
        this.jobMonitorService = jobMonitorService;
        this.statementQueue = statementQueue;
        this.logger = new common_1.Logger(DocumentProcessingController_1.name);
    }
    async processDocument(userId, file, body) {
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
    async reprocessDocument(userId, requestId, body) {
        if (!body.provider && !body.aiProvider && !body.processingMethod) {
            throw new common_1.BadRequestException('provider, aiProvider, or processingMethod is required');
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
    async saveEditedData(userId, responseId, editedData) {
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
    async getRetryHistory(userId, requestId) {
        const history = await this.documentProcessingService.getProcessingHistory(userId, requestId);
        return {
            success: true,
            data: history,
        };
    }
    async mergeResults(userId, responseIds) {
        if (!responseIds || responseIds.length < 2) {
            throw new Error('At least 2 response IDs are required for merging');
        }
        const merged = await this.documentProcessingService.mergeProviderResults(userId, responseIds);
        return {
            success: true,
            data: merged,
        };
    }
    async getUserHistory(userId, limit, offset, accountId) {
        const requests = await this.documentProcessingService.getUserHistory(userId, limit ? parseInt(limit, 10) : 50, offset ? parseInt(offset, 10) : 0, accountId);
        return {
            success: true,
            data: requests,
        };
    }
    async getRequest(userId, requestId) {
        const request = await this.documentProcessingService.getRequest(userId, requestId);
        return {
            success: true,
            data: request,
        };
    }
    async processStatement(req, file, dto) {
        if (!file) {
            throw new common_1.BadRequestException('No file uploaded');
        }
        const userId = req.user.id;
        const toBool = (v) => (typeof v === 'string' ? v === 'true' : v);
        dto.rememberPassword = toBool(dto.rememberPassword);
        dto.autoGeneratePasswords = toBool(dto.autoGeneratePasswords);
        dto.storeTrainingData = toBool(dto.storeTrainingData);
        dto.overrideWrongAccount = toBool(dto.overrideWrongAccount);
        this.logger.log(`[processStatement] Queueing statement: ${file.originalname} for user ${userId}, ` +
            `accountId: ${dto.accountId || 'none'}, method: ${dto.processingMethod || 'auto'}, ` +
            `password provided: ${dto.password ? 'YES' : 'NO'} (length=${dto.password?.length || 0}), ` +
            `autoGen: ${dto.autoGeneratePasswords}, rememberPassword: ${dto.rememberPassword}`);
        this.logger.debug(`[processStatement] Full DTO: ${JSON.stringify(dto)}`);
        const queuedRequest = await this.documentProcessingService.createQueuedStatementRequest(userId, file, dto);
        const monitorJob = await this.jobMonitorService.createJob(entities_1.JobKind.DOCUMENT_PROCESSING, userId, {
            fileName: file.originalname,
            requestId: queuedRequest.id,
        });
        const job = await this.statementQueue.add('process-statement', {
            requestId: queuedRequest.id,
            userId,
            filePath: file.path,
            fileName: file.originalname,
            fileSize: file.size,
            mimeType: file.mimetype,
            dto,
        }, { jobId: monitorJob.id });
        this.logger.log(`[processStatement] ✅ Statement queued successfully. Job ID: ${job.id}`);
        return {
            success: true,
            message: 'Statement processing started',
            jobId: job.id,
            requestId: queuedRequest.id,
            status: 'queued',
            fileName: file.originalname,
        };
    }
    async getJobStatus(userId, jobId) {
        const job = await this.statementQueue.getJob(jobId);
        if (!job) {
            throw new common_1.BadRequestException('Job not found');
        }
        if (job.data?.userId !== userId) {
            throw new common_1.NotFoundException('Job not found');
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
    async findMatchingAccountForEmail(req, body) {
        const userId = req.user.id;
        return await this.documentProcessingService.findMatchingAccountForEmail(userId, body);
    }
    async deleteStatement(userId, importLogId, deleteTransactions) {
        const result = await this.documentProcessingService.deleteStatement(userId, importLogId, deleteTransactions === 'true');
        return {
            success: true,
            data: result,
        };
    }
    async getReviewQueue(userId, status, limit, offset) {
        const queue = await this.documentProcessingService.getReviewQueue(userId, {
            status: status,
            limit: limit ? parseInt(limit, 10) : undefined,
            offset: offset ? parseInt(offset, 10) : undefined,
        });
        return {
            success: true,
            data: queue,
        };
    }
    async resolveReview(userId, reviewId, resolutionNotes) {
        const resolved = await this.documentProcessingService.resolveReview(userId, reviewId, resolutionNotes);
        return {
            success: true,
            data: resolved,
        };
    }
};
exports.DocumentProcessingController = DocumentProcessingController;
__decorate([
    (0, common_1.Post)('process'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    (0, common_1.UseInterceptors)((0, platform_express_1.FileInterceptor)('file', {
        storage: (0, multer_1.diskStorage)({
            destination: './uploads/documents',
            filename: (_req, file, cb) => {
                const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
                cb(null, `${uniqueSuffix}${(0, path_1.extname)(file.originalname)}`);
            },
        }),
        limits: {
            fileSize: 10 * 1024 * 1024,
        },
        fileFilter: (_req, file, cb) => {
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
            }
            else {
                cb(new Error('Invalid file type. Only images and PDFs are allowed.'), false);
            }
        },
    })),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.UploadedFile)()),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, Object]),
    __metadata("design:returntype", Promise)
], DocumentProcessingController.prototype, "processDocument", null);
__decorate([
    (0, common_1.Post)(':id/reprocess'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", Promise)
], DocumentProcessingController.prototype, "reprocessDocument", null);
__decorate([
    (0, common_1.Patch)('response/:id/edit'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Body)('editedData')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", Promise)
], DocumentProcessingController.prototype, "saveEditedData", null);
__decorate([
    (0, common_1.Get)(':id/retry-history'),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], DocumentProcessingController.prototype, "getRetryHistory", null);
__decorate([
    (0, common_1.Post)('merge'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Body)('responseIds')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Array]),
    __metadata("design:returntype", Promise)
], DocumentProcessingController.prototype, "mergeResults", null);
__decorate([
    (0, common_1.Get)('history'),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Query)('limit')),
    __param(2, (0, common_1.Query)('offset')),
    __param(3, (0, common_1.Query)('accountId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String, String]),
    __metadata("design:returntype", Promise)
], DocumentProcessingController.prototype, "getUserHistory", null);
__decorate([
    (0, common_1.Get)(':id'),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], DocumentProcessingController.prototype, "getRequest", null);
__decorate([
    (0, common_1.Post)('process-statement'),
    (0, common_1.UseInterceptors)((0, platform_express_1.FileInterceptor)('file', {
        storage: (0, multer_1.diskStorage)({
            destination: './uploads',
            filename: (_req, file, cb) => {
                const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
                const safeName = (0, path_1.basename)(file.originalname);
                cb(null, uniqueSuffix + '-' + safeName);
            },
        }),
        limits: { fileSize: 10 * 1024 * 1024 },
        fileFilter: (_req, file, cb) => {
            if (file.mimetype === 'application/pdf') {
                cb(null, true);
            }
            else {
                cb(new Error('Only PDF files are allowed'), false);
            }
        },
    })),
    (0, swagger_1.ApiOperation)({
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
    }),
    (0, swagger_1.ApiConsumes)('multipart/form-data'),
    (0, swagger_1.ApiBody)({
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
                    description: 'Proceed even when the uploaded statement appears to belong to another account',
                    default: false,
                },
            },
        },
    }),
    (0, swagger_1.ApiResponse)({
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
    }),
    (0, swagger_1.ApiResponse)({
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
    }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.UploadedFile)()),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object, process_statement_with_password_dto_1.ProcessStatementWithPasswordDto]),
    __metadata("design:returntype", Promise)
], DocumentProcessingController.prototype, "processStatement", null);
__decorate([
    (0, common_1.Get)('job/:jobId'),
    (0, swagger_1.ApiOperation)({ summary: 'Get statement processing job status' }),
    (0, swagger_1.ApiResponse)({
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
    }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Param)('jobId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], DocumentProcessingController.prototype, "getJobStatus", null);
__decorate([
    (0, common_1.Post)('find-matching-account'),
    (0, swagger_1.ApiOperation)({
        summary: 'Find best matching account for email expense',
        description: 'Used to automatically match email expenses to correct accounts',
    }),
    (0, swagger_1.ApiBody)({
        schema: {
            type: 'object',
            properties: {
                accountNumber: { type: 'string', example: '****1234' },
                bankName: { type: 'string', example: 'HDFC Bank' },
                keywords: { type: 'array', items: { type: 'string' }, example: ['hdfc', 'savings'] },
            },
        },
    }),
    (0, swagger_1.ApiResponse)({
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
    }),
    (0, swagger_1.ApiResponse)({
        status: 200,
        description: 'No matching account found (confidence < 70%)',
        schema: { type: 'null' },
    }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], DocumentProcessingController.prototype, "findMatchingAccountForEmail", null);
__decorate([
    (0, common_1.Delete)(':id'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    (0, swagger_1.ApiOperation)({
        summary: 'Delete a statement',
        description: 'Delete a statement and optionally remove all associated transactions',
    }),
    (0, swagger_1.ApiResponse)({
        status: 200,
        description: 'Statement deleted successfully',
    }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Query)('deleteTransactions')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String]),
    __metadata("design:returntype", Promise)
], DocumentProcessingController.prototype, "deleteStatement", null);
__decorate([
    (0, common_1.Get)('review-queue'),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Query)('status')),
    __param(2, (0, common_1.Query)('limit')),
    __param(3, (0, common_1.Query)('offset')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String, String]),
    __metadata("design:returntype", Promise)
], DocumentProcessingController.prototype, "getReviewQueue", null);
__decorate([
    (0, common_1.Patch)('review/:id/resolve'),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Body)('resolutionNotes')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String]),
    __metadata("design:returntype", Promise)
], DocumentProcessingController.prototype, "resolveReview", null);
exports.DocumentProcessingController = DocumentProcessingController = DocumentProcessingController_1 = __decorate([
    (0, common_1.Controller)('document-processing'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    __param(2, (0, bull_1.InjectQueue)('statement-processing')),
    __metadata("design:paramtypes", [document_processing_service_1.DocumentProcessingService,
        job_monitor_service_1.JobMonitorService, Object])
], DocumentProcessingController);
//# sourceMappingURL=document-processing.controller.js.map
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
var DocumentProcessingProcessor_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.DocumentProcessingProcessor = void 0;
const bull_1 = require("@nestjs/bull");
const common_1 = require("@nestjs/common");
const document_processing_service_1 = require("./document-processing.service");
const job_monitor_service_1 = require("../job-monitor/job-monitor.service");
const entities_1 = require("../../database/entities");
const path_1 = require("path");
let DocumentProcessingProcessor = DocumentProcessingProcessor_1 = class DocumentProcessingProcessor {
    constructor(documentProcessingService, jobMonitorService) {
        this.documentProcessingService = documentProcessingService;
        this.jobMonitorService = jobMonitorService;
        this.logger = new common_1.Logger(DocumentProcessingProcessor_1.name);
    }
    async handleStatementProcessing(job) {
        this.logger.log(`[Job ${job.id}] Processing statement: ${job.data.fileName} for user ${job.data.userId}`);
        const startTime = Date.now();
        try {
            const file = {
                fieldname: 'file',
                originalname: job.data.fileName,
                encoding: '7bit',
                mimetype: job.data.mimeType,
                size: job.data.fileSize,
                path: job.data.filePath,
                filename: job.data.fileName,
                destination: (0, path_1.dirname)(job.data.filePath),
                buffer: null,
                stream: null,
            };
            const result = await this.documentProcessingService.processStatementWithPassword(job.data.userId, file, job.data.dto, {
                requestId: job.data.requestId,
            });
            const processingTime = Date.now() - startTime;
            this.logger.log(`[Job ${job.id}] ✅ Statement processed successfully in ${processingTime}ms. ` +
                `Transactions: ${result.parseResult?.transactions?.length || 0}, ` +
                `Confidence: ${result.parseResult?.confidence}%`);
            await job.progress(100);
            return {
                success: true,
                result,
                processingTimeMs: processingTime,
            };
        }
        catch (error) {
            const processingTime = Date.now() - startTime;
            this.logger.error(`[Job ${job.id}] ❌ Statement processing failed after ${processingTime}ms: ${error.message}`, error.stack);
            throw error;
        }
    }
    async handleDocumentProcessing(job) {
        this.logger.log(`[Job ${job.id}] Processing document: ${job.data.fileName} for user ${job.data.userId}`);
        const startTime = Date.now();
        try {
            const file = {
                fieldname: 'file',
                originalname: job.data.fileName,
                encoding: '7bit',
                mimetype: job.data.mimeType,
                size: job.data.fileSize,
                path: job.data.filePath,
                filename: job.data.fileName,
                destination: (0, path_1.dirname)(job.data.filePath),
                buffer: null,
                stream: null,
            };
            const result = await this.documentProcessingService.processDocument({
                userId: job.data.userId,
                file,
                accountId: job.data.accountId,
                provider: job.data.provider,
            });
            const processingTime = Date.now() - startTime;
            this.logger.log(`[Job ${job.id}] ✅ Document processed successfully in ${processingTime}ms. ` +
                `Provider: ${result.response.provider}`);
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
        }
        catch (error) {
            const processingTime = Date.now() - startTime;
            this.logger.error(`[Job ${job.id}] ❌ Document processing failed after ${processingTime}ms: ${error.message}`, error.stack);
            throw error;
        }
    }
    onActive(job) {
        this.logger.log(`[Job ${job.id}] Started processing: ${job.data.fileName}`);
        if (job.name === 'process-statement') {
            void this.jobMonitorService.updateJobStatus(String(job.id), entities_1.JobStatus.ACTIVE);
        }
    }
    onCompleted(job, _result) {
        this.logger.log(`[Job ${job.id}] Completed processing: ${job.data.fileName}`);
        if (job.name === 'process-statement') {
            void this.jobMonitorService.updateJobStatus(String(job.id), entities_1.JobStatus.COMPLETED);
        }
    }
    onFailed(job, error) {
        this.logger.error(`[Job ${job.id}] ❌ Failed processing: ${job.data.fileName}. Error: ${error.message}`);
        if (job.name === 'process-statement') {
            void this.jobMonitorService.updateJobStatus(String(job.id), entities_1.JobStatus.FAILED, error.message);
        }
    }
};
exports.DocumentProcessingProcessor = DocumentProcessingProcessor;
__decorate([
    (0, bull_1.Process)('process-statement'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], DocumentProcessingProcessor.prototype, "handleStatementProcessing", null);
__decorate([
    (0, bull_1.Process)('process-document'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], DocumentProcessingProcessor.prototype, "handleDocumentProcessing", null);
__decorate([
    (0, bull_1.OnQueueActive)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], DocumentProcessingProcessor.prototype, "onActive", null);
__decorate([
    (0, bull_1.OnQueueCompleted)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], DocumentProcessingProcessor.prototype, "onCompleted", null);
__decorate([
    (0, bull_1.OnQueueFailed)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Error]),
    __metadata("design:returntype", void 0)
], DocumentProcessingProcessor.prototype, "onFailed", null);
exports.DocumentProcessingProcessor = DocumentProcessingProcessor = DocumentProcessingProcessor_1 = __decorate([
    (0, bull_1.Processor)('statement-processing'),
    __metadata("design:paramtypes", [document_processing_service_1.DocumentProcessingService,
        job_monitor_service_1.JobMonitorService])
], DocumentProcessingProcessor);
//# sourceMappingURL=document-processing.processor.js.map
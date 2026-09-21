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
var CategoryRecalibrationProcessor_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.CategoryRecalibrationProcessor = void 0;
const bull_1 = require("@nestjs/bull");
const common_1 = require("@nestjs/common");
const categories_service_1 = require("./categories.service");
const job_monitor_service_1 = require("../job-monitor/job-monitor.service");
const entities_1 = require("../../database/entities");
let CategoryRecalibrationProcessor = CategoryRecalibrationProcessor_1 = class CategoryRecalibrationProcessor {
    constructor(categoriesService, jobMonitorService) {
        this.categoriesService = categoriesService;
        this.jobMonitorService = jobMonitorService;
        this.logger = new common_1.Logger(CategoryRecalibrationProcessor_1.name);
    }
    async handleApplyRecalibration(job) {
        this.logger.log(`[Job ${job.id}] Applying ${job.data.actions.length} category recalibration action(s) for user ${job.data.userId}`);
        try {
            const result = await this.categoriesService.applyRecalibration(job.data.userId, job.data.actions);
            this.logger.log(`[Job ${job.id}] ✅ Recalibration applied: ${result.applied.length} applied, ${result.skipped.length} skipped`);
            await job.progress(100);
            return result;
        }
        catch (error) {
            this.logger.error(`[Job ${job.id}] ❌ Recalibration failed: ${error.message}`, error.stack);
            throw error;
        }
    }
    onActive(job) {
        this.logger.log(`[Job ${job.id}] Started recalibration for user ${job.data.userId}`);
        if (job.name === 'apply-recalibration') {
            void this.jobMonitorService.updateJobStatus(String(job.id), entities_1.JobStatus.ACTIVE);
        }
    }
    onCompleted(job) {
        this.logger.log(`[Job ${job.id}] Completed recalibration for user ${job.data.userId}`);
        if (job.name === 'apply-recalibration') {
            void this.jobMonitorService.updateJobStatus(String(job.id), entities_1.JobStatus.COMPLETED);
        }
    }
    onFailed(job, error) {
        this.logger.error(`[Job ${job.id}] ❌ Failed recalibration for user ${job.data.userId}. Error: ${error.message}`);
        if (job.name === 'apply-recalibration') {
            void this.jobMonitorService.updateJobStatus(String(job.id), entities_1.JobStatus.FAILED, error.message);
        }
    }
};
exports.CategoryRecalibrationProcessor = CategoryRecalibrationProcessor;
__decorate([
    (0, bull_1.Process)('apply-recalibration'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], CategoryRecalibrationProcessor.prototype, "handleApplyRecalibration", null);
__decorate([
    (0, bull_1.OnQueueActive)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], CategoryRecalibrationProcessor.prototype, "onActive", null);
__decorate([
    (0, bull_1.OnQueueCompleted)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], CategoryRecalibrationProcessor.prototype, "onCompleted", null);
__decorate([
    (0, bull_1.OnQueueFailed)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Error]),
    __metadata("design:returntype", void 0)
], CategoryRecalibrationProcessor.prototype, "onFailed", null);
exports.CategoryRecalibrationProcessor = CategoryRecalibrationProcessor = CategoryRecalibrationProcessor_1 = __decorate([
    (0, bull_1.Processor)('category-recalibration'),
    __metadata("design:paramtypes", [categories_service_1.CategoriesService,
        job_monitor_service_1.JobMonitorService])
], CategoryRecalibrationProcessor);
//# sourceMappingURL=category-recalibration.processor.js.map
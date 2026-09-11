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
exports.JobMonitorController = void 0;
const common_1 = require("@nestjs/common");
const bull_1 = require("@nestjs/bull");
const jwt_auth_guard_1 = require("../../common/guards/jwt-auth.guard");
const roles_guard_1 = require("../../common/guards/roles.guard");
const roles_decorator_1 = require("../../common/decorators/roles.decorator");
const entities_1 = require("../../database/entities");
const job_monitor_service_1 = require("./job-monitor.service");
const entities_2 = require("../../database/entities");
const dto_1 = require("./dto");
let JobMonitorController = class JobMonitorController {
    constructor(jobMonitorService, reportsQueue, insightsQueue, emailQueue, transactionJobsQueue, statementProcessingQueue) {
        this.jobMonitorService = jobMonitorService;
        this.reportsQueue = reportsQueue;
        this.insightsQueue = insightsQueue;
        this.emailQueue = emailQueue;
        this.transactionJobsQueue = transactionJobsQueue;
        this.statementProcessingQueue = statementProcessingQueue;
    }
    async getJobs(query) {
        return await this.jobMonitorService.getJobs(query);
    }
    async getJobById(id) {
        return await this.jobMonitorService.getJobByIdForApi(id);
    }
    async getJobLogs(id) {
        return await this.jobMonitorService.getJobLogs(id);
    }
    async getStatistics() {
        return await this.jobMonitorService.getJobStatistics();
    }
    async retryJob(id, dto) {
        const job = await this.jobMonitorService.getJobById(id);
        const queue = this.getQueue(job.kind);
        if (!queue) {
            throw new common_1.NotFoundException(`Queue ${job.kind} not found`);
        }
        const bullJob = await queue.getJob(job.id);
        if (!bullJob) {
            throw new common_1.NotFoundException(`Bull job ${job.id} not found in queue`);
        }
        if (dto.resetAttempts) {
            await bullJob.retry();
        }
        else {
            await bullJob.retry();
        }
        await this.jobMonitorService.updateJobStatus(job.id, 'waiting');
        return { success: true, message: 'Job retried successfully' };
    }
    async cancelJob(id) {
        const job = await this.jobMonitorService.getJobById(id);
        const queue = this.getQueue(job.kind);
        if (!queue) {
            throw new common_1.NotFoundException(`Queue ${job.kind} not found`);
        }
        const bullJob = await queue.getJob(job.id);
        if (bullJob) {
            await bullJob.remove();
        }
        await this.jobMonitorService.deleteJob(id);
        return { success: true, message: 'Job cancelled successfully' };
    }
    async getQueueStatus(queueName) {
        const queue = this.getQueue(queueName);
        if (!queue) {
            throw new common_1.NotFoundException(`Queue ${queueName} not found`);
        }
        const [waiting, active, completed, failed, delayed, paused, isPaused] = await Promise.all([
            queue.getWaitingCount(),
            queue.getActiveCount(),
            queue.getCompletedCount(),
            queue.getFailedCount(),
            queue.getDelayedCount(),
            queue.getPausedCount(),
            queue.isPaused(),
        ]);
        return {
            queueName,
            isPaused,
            counts: {
                waiting,
                active,
                completed,
                failed,
                delayed,
                paused,
            },
        };
    }
    async controlQueue(queueName, dto) {
        const queue = this.getQueue(queueName);
        if (!queue) {
            throw new common_1.NotFoundException(`Queue ${queueName} not found`);
        }
        switch (dto.action) {
            case dto_1.QueueAction.PAUSE:
                await queue.pause(true);
                return { success: true, message: 'Queue paused' };
            case dto_1.QueueAction.RESUME:
                await queue.resume();
                return { success: true, message: 'Queue resumed' };
            case dto_1.QueueAction.CLEAN:
                const [completedRemoved, failedRemoved] = await Promise.all([
                    queue.clean(dto.grace || 0, 'completed'),
                    queue.clean(dto.grace || 0, 'failed'),
                ]);
                return {
                    success: true,
                    message: `Cleaned ${completedRemoved.length + failedRemoved.length} jobs`,
                };
            case dto_1.QueueAction.DRAIN:
                await queue.empty();
                return { success: true, message: 'Queue drained' };
            default:
                throw new common_1.BadRequestException(`Unknown action: ${dto.action}`);
        }
    }
    async cleanJobs(dto) {
        const count = await this.jobMonitorService.cleanOldJobs(dto);
        return { success: true, message: `Cleaned ${count} jobs` };
    }
    async checkStuckJobs() {
        const count = await this.jobMonitorService.checkStuckJobs();
        return { success: true, message: `Found ${count} stuck jobs` };
    }
    async getQueues() {
        return {
            queues: [
                { name: 'reports', description: 'Report generation jobs' },
                { name: 'insights', description: 'AI insights generation jobs' },
                { name: 'email', description: 'Email synchronization jobs' },
                { name: 'transaction-jobs', description: 'Transaction processing jobs' },
                { name: 'statement-processing', description: 'Statement processing and OCR jobs' },
            ],
        };
    }
    getQueue(queueName) {
        switch (queueName) {
            case 'reports':
                return this.reportsQueue;
            case 'insights':
                return this.insightsQueue;
            case 'email':
                return this.emailQueue;
            case 'transaction-jobs':
                return this.transactionJobsQueue;
            case 'statement-processing':
            case entities_2.JobKind.DOCUMENT_PROCESSING:
                return this.statementProcessingQueue;
            default:
                return null;
        }
    }
};
exports.JobMonitorController = JobMonitorController;
__decorate([
    (0, common_1.Get)('jobs'),
    __param(0, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [dto_1.JobQueryDto]),
    __metadata("design:returntype", Promise)
], JobMonitorController.prototype, "getJobs", null);
__decorate([
    (0, common_1.Get)('jobs/:id'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], JobMonitorController.prototype, "getJobById", null);
__decorate([
    (0, common_1.Get)('jobs/:id/logs'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], JobMonitorController.prototype, "getJobLogs", null);
__decorate([
    (0, common_1.Get)('statistics'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], JobMonitorController.prototype, "getStatistics", null);
__decorate([
    (0, common_1.Post)('jobs/:id/retry'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, dto_1.RetryJobDto]),
    __metadata("design:returntype", Promise)
], JobMonitorController.prototype, "retryJob", null);
__decorate([
    (0, common_1.Delete)('jobs/:id'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], JobMonitorController.prototype, "cancelJob", null);
__decorate([
    (0, common_1.Get)('queues/:queueName/status'),
    __param(0, (0, common_1.Param)('queueName')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], JobMonitorController.prototype, "getQueueStatus", null);
__decorate([
    (0, common_1.Post)('queues/:queueName/control'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    __param(0, (0, common_1.Param)('queueName')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, dto_1.QueueControlDto]),
    __metadata("design:returntype", Promise)
], JobMonitorController.prototype, "controlQueue", null);
__decorate([
    (0, common_1.Post)('jobs/clean'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [dto_1.CleanJobsDto]),
    __metadata("design:returntype", Promise)
], JobMonitorController.prototype, "cleanJobs", null);
__decorate([
    (0, common_1.Post)('jobs/check-stuck'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], JobMonitorController.prototype, "checkStuckJobs", null);
__decorate([
    (0, common_1.Get)('queues'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], JobMonitorController.prototype, "getQueues", null);
exports.JobMonitorController = JobMonitorController = __decorate([
    (0, common_1.Controller)('job-monitor'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(entities_1.UserRole.ADMIN),
    __param(1, (0, bull_1.InjectQueue)('reports')),
    __param(2, (0, bull_1.InjectQueue)('insights')),
    __param(3, (0, bull_1.InjectQueue)('email')),
    __param(4, (0, bull_1.InjectQueue)('transaction-jobs')),
    __param(5, (0, bull_1.InjectQueue)('statement-processing')),
    __metadata("design:paramtypes", [job_monitor_service_1.JobMonitorService, Object, Object, Object, Object, Object])
], JobMonitorController);
//# sourceMappingURL=job-monitor.controller.js.map
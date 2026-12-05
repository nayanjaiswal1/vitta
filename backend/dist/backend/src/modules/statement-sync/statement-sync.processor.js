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
Object.defineProperty(exports, "__esModule", { value: true });
exports.StatementSyncProcessor = exports.STATEMENT_SYNC_QUEUE = void 0;
const bull_1 = require("@nestjs/bull");
const entities_1 = require("../../database/entities");
const job_monitor_service_1 = require("../job-monitor/job-monitor.service");
const statement_sync_service_1 = require("./statement-sync.service");
exports.STATEMENT_SYNC_QUEUE = 'statement-sync';
let StatementSyncProcessor = class StatementSyncProcessor {
    constructor(statementSyncService, jobMonitorService) {
        this.statementSyncService = statementSyncService;
        this.jobMonitorService = jobMonitorService;
    }
    apply(job) {
        return this.statementSyncService.apply(job.data.userId, job.data.dto, (percent) => job.progress(percent));
    }
    onActive(job) {
        void this.jobMonitorService.updateJobStatus(String(job.id), entities_1.JobStatus.ACTIVE);
    }
    onCompleted(job) {
        void this.jobMonitorService.updateJobStatus(String(job.id), entities_1.JobStatus.COMPLETED);
    }
    onFailed(job, error) {
        void this.jobMonitorService.updateJobStatus(String(job.id), entities_1.JobStatus.FAILED, error.message);
    }
};
exports.StatementSyncProcessor = StatementSyncProcessor;
__decorate([
    (0, bull_1.Process)('apply'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], StatementSyncProcessor.prototype, "apply", null);
__decorate([
    (0, bull_1.OnQueueActive)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], StatementSyncProcessor.prototype, "onActive", null);
__decorate([
    (0, bull_1.OnQueueCompleted)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], StatementSyncProcessor.prototype, "onCompleted", null);
__decorate([
    (0, bull_1.OnQueueFailed)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Error]),
    __metadata("design:returntype", void 0)
], StatementSyncProcessor.prototype, "onFailed", null);
exports.StatementSyncProcessor = StatementSyncProcessor = __decorate([
    (0, bull_1.Processor)(exports.STATEMENT_SYNC_QUEUE),
    __metadata("design:paramtypes", [statement_sync_service_1.StatementSyncService,
        job_monitor_service_1.JobMonitorService])
], StatementSyncProcessor);

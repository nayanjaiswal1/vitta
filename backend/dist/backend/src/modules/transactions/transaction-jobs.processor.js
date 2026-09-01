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
var TransactionJobsProcessor_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.TransactionJobsProcessor = exports.TRANSACTION_JOBS_QUEUE = void 0;
const bull_1 = require("@nestjs/bull");
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const entities_1 = require("../../database/entities");
const audit_service_1 = require("../audit/audit.service");
const transaction_pattern_service_1 = require("./transaction-pattern.service");
exports.TRANSACTION_JOBS_QUEUE = 'transaction-jobs';
let TransactionJobsProcessor = TransactionJobsProcessor_1 = class TransactionJobsProcessor {
    constructor(transactionRepository, patternService, auditService) {
        this.transactionRepository = transactionRepository;
        this.patternService = patternService;
        this.auditService = auditService;
        this.logger = new common_1.Logger(TransactionJobsProcessor_1.name);
    }
    async handlePatternLearning(job) {
        const { transactionId } = job.data;
        try {
            this.logger.debug(`Learning pattern from transaction ${transactionId}`);
            const transaction = await this.transactionRepository.findOne({
                where: { id: transactionId },
                relations: ['tags', 'category', 'account'],
            });
            if (!transaction) {
                this.logger.warn(`Transaction ${transactionId} not found for pattern learning`);
                return { success: false, reason: 'Transaction not found' };
            }
            await this.patternService.learnFromTransaction(transaction);
            this.logger.debug(`Successfully learned pattern from transaction ${transactionId}`);
            return { success: true };
        }
        catch (error) {
            this.logger.error(`Failed to learn pattern from transaction ${transactionId}`, error instanceof Error ? error.stack : String(error));
            return { success: false, error: error instanceof Error ? error.message : String(error) };
        }
    }
    async handleAuditLog(job) {
        const { userId, action, transactionId, oldValues, newValues, description } = job.data;
        try {
            this.logger.debug(`Creating audit log for transaction ${transactionId}`);
            await this.auditService.logTransactionChange(userId, action, transactionId, oldValues, newValues, description);
            this.logger.debug(`Successfully created audit log for transaction ${transactionId}`);
            return { success: true };
        }
        catch (error) {
            this.logger.error(`Failed to create audit log for transaction ${transactionId}`, error instanceof Error ? error.stack : String(error));
            throw error;
        }
    }
    async handleBatchAuditLog(job) {
        const { logs } = job.data;
        try {
            this.logger.debug(`Creating ${logs.length} audit logs in batch`);
            for (const log of logs) {
                await this.auditService.logTransactionChange(log.userId, log.action, log.transactionId, log.oldValues, log.newValues, log.description);
            }
            this.logger.debug(`Successfully created ${logs.length} audit logs`);
            return { success: true, count: logs.length };
        }
        catch (error) {
            this.logger.error(`Failed to create batch audit logs`, error instanceof Error ? error.stack : String(error));
            throw error;
        }
    }
};
exports.TransactionJobsProcessor = TransactionJobsProcessor;
__decorate([
    (0, bull_1.Process)('pattern-learning'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], TransactionJobsProcessor.prototype, "handlePatternLearning", null);
__decorate([
    (0, bull_1.Process)('audit-log'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], TransactionJobsProcessor.prototype, "handleAuditLog", null);
__decorate([
    (0, bull_1.Process)('batch-audit-log'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], TransactionJobsProcessor.prototype, "handleBatchAuditLog", null);
exports.TransactionJobsProcessor = TransactionJobsProcessor = TransactionJobsProcessor_1 = __decorate([
    (0, bull_1.Processor)(exports.TRANSACTION_JOBS_QUEUE),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.Transaction)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        transaction_pattern_service_1.TransactionPatternService,
        audit_service_1.AuditService])
], TransactionJobsProcessor);
//# sourceMappingURL=transaction-jobs.processor.js.map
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
var JobMonitorService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.JobMonitorService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const entities_1 = require("../../database/entities");
const QUEUE_NAME_BY_KIND = {
    [entities_1.JobKind.DOCUMENT_PROCESSING]: 'statement-processing',
    [entities_1.JobKind.EMAIL_SYNC]: 'email',
    [entities_1.JobKind.TRANSACTION_IMPORT]: 'transaction-jobs',
    [entities_1.JobKind.REPORT_GENERATION]: 'reports',
    [entities_1.JobKind.INSIGHTS_GENERATION]: 'insights',
    [entities_1.JobKind.CATEGORY_RECALIBRATION]: 'category-recalibration',
};
function toApiJob(job) {
    const duration = job.startedAt && job.completedAt ? job.completedAt.getTime() - job.startedAt.getTime() : 0;
    return {
        id: job.id,
        bullJobId: job.id,
        queueName: QUEUE_NAME_BY_KIND[job.kind] ?? job.kind,
        type: job.kind,
        status: job.status,
        priority: job.priority,
        data: job.payload,
        progress: null,
        result: job.result,
        error: job.errorMessage,
        stackTrace: null,
        attempts: job.attempts,
        maxAttempts: job.maxAttempts,
        userId: job.userId,
        startedAt: job.startedAt,
        completedAt: job.completedAt,
        failedAt: job.status === entities_1.JobStatus.FAILED ? job.completedAt : null,
        processedBy: null,
        duration,
        timeout: null,
        isDuplicate: false,
        deduplicationKey: null,
        rateLimitKey: null,
        metadata: job.payload,
        createdAt: job.createdAt,
        updatedAt: job.updatedAt,
    };
}
let JobMonitorService = JobMonitorService_1 = class JobMonitorService {
    constructor(jobRepository, jobLogRepository) {
        this.jobRepository = jobRepository;
        this.jobLogRepository = jobLogRepository;
        this.logger = new common_1.Logger(JobMonitorService_1.name);
    }
    async createJob(kind, userId, payload) {
        const job = this.jobRepository.create({
            kind,
            status: entities_1.JobStatus.WAITING,
            priority: entities_1.JobPriority.NORMAL,
            payload,
            userId: userId ?? null,
        });
        return this.jobRepository.save(job);
    }
    async updateJobStatus(id, status, errorMessage) {
        const job = await this.jobRepository.findOne({ where: { id } });
        if (!job) {
            this.logger.warn(`Job ${id} not found`);
            return null;
        }
        job.status = status;
        if (status === entities_1.JobStatus.ACTIVE && !job.startedAt) {
            job.startedAt = new Date();
        }
        if (status === entities_1.JobStatus.COMPLETED) {
            job.completedAt = new Date();
        }
        if (errorMessage) {
            job.errorMessage = errorMessage;
            job.attempts += 1;
        }
        return this.jobRepository.save(job);
    }
    async logJobMessage(jobId, level, message, data) {
        const log = this.jobLogRepository.create({ jobId, level, message, data });
        await this.jobLogRepository.save(log);
    }
    async getJobs(query) {
        const { status, userId, page = 1, limit = 20, sortBy = 'createdAt', sortOrder = 'DESC', } = query;
        const qb = this.jobRepository.createQueryBuilder('job');
        if (status)
            qb.andWhere('job.status = :status', { status });
        if (userId)
            qb.andWhere('job.userId = :userId', { userId });
        qb.orderBy(`job.${sortBy}`, sortOrder)
            .skip((page - 1) * limit)
            .take(limit);
        const [jobs, total] = await qb.getManyAndCount();
        return { jobs: jobs.map(toApiJob), total, page, limit, totalPages: Math.ceil(total / limit) };
    }
    async getJobById(id) {
        const job = await this.jobRepository.findOne({ where: { id } });
        if (!job)
            throw new common_1.NotFoundException(`Job ${id} not found`);
        return job;
    }
    async getJobByIdForApi(id) {
        return toApiJob(await this.getJobById(id));
    }
    async getJobLogs(jobId, limit = 100) {
        return this.jobLogRepository.find({
            where: { jobId },
            order: { createdAt: 'DESC' },
            take: limit,
        });
    }
    async getJobStatistics(userId) {
        const qb = this.jobRepository.createQueryBuilder('job');
        if (userId)
            qb.where('job.userId = :userId', { userId });
        const [total, waiting, active, completed, failed, delayed, paused, byKindRows, completedJobs] = await Promise.all([
            qb.getCount(),
            qb.clone().andWhere('job.status = :s', { s: entities_1.JobStatus.WAITING }).getCount(),
            qb.clone().andWhere('job.status = :s', { s: entities_1.JobStatus.ACTIVE }).getCount(),
            qb.clone().andWhere('job.status = :s', { s: entities_1.JobStatus.COMPLETED }).getCount(),
            qb.clone().andWhere('job.status = :s', { s: entities_1.JobStatus.FAILED }).getCount(),
            qb.clone().andWhere('job.status = :s', { s: entities_1.JobStatus.DELAYED }).getCount(),
            qb.clone().andWhere('job.status = :s', { s: entities_1.JobStatus.PAUSED }).getCount(),
            qb
                .clone()
                .select('job.kind', 'kind')
                .addSelect('COUNT(*)', 'count')
                .groupBy('job.kind')
                .getRawMany(),
            qb
                .clone()
                .andWhere('job.status = :s', { s: entities_1.JobStatus.COMPLETED })
                .andWhere('job.started_at IS NOT NULL')
                .andWhere('job.completed_at IS NOT NULL')
                .getMany(),
        ]);
        const totalProcessed = completed + failed;
        const byType = Object.fromEntries(byKindRows.map((row) => [row.kind, Number(row.count)]));
        const avgDuration = completedJobs.length
            ? Math.round(completedJobs.reduce((sum, job) => sum + (job.completedAt.getTime() - job.startedAt.getTime()), 0) / completedJobs.length)
            : 0;
        return {
            total,
            byStatus: { waiting, active, completed, failed, delayed, paused },
            byType,
            successRate: totalProcessed > 0 ? Math.round((completed / totalProcessed) * 10000) / 100 : 0,
            avgDuration,
            activeJobs: active,
        };
    }
    async cleanOldJobs(dto) {
        const { status, olderThanDays = 30 } = dto;
        const date = new Date();
        date.setDate(date.getDate() - olderThanDays);
        const qb = this.jobRepository
            .createQueryBuilder()
            .delete()
            .where('created_at < :date', { date });
        if (status)
            qb.andWhere('status = :status', { status });
        const result = await qb.execute();
        this.logger.log(`Cleaned ${result.affected} old jobs`);
        return result.affected || 0;
    }
    async deleteJob(id) {
        const job = await this.getJobById(id);
        await this.jobRepository.remove(job);
    }
    async checkStuckJobs() {
        const threshold = new Date();
        threshold.setMinutes(threshold.getMinutes() - 30);
        const stuckJobs = await this.jobRepository
            .createQueryBuilder('job')
            .where('job.status = :status', { status: entities_1.JobStatus.ACTIVE })
            .andWhere('job.started_at < :threshold', { threshold })
            .getMany();
        for (const job of stuckJobs) {
            job.status = entities_1.JobStatus.STUCK;
            await this.jobRepository.save(job);
        }
        return stuckJobs.length;
    }
    async getRecentFailedJobs(minutes = 60) {
        const threshold = new Date();
        threshold.setMinutes(threshold.getMinutes() - minutes);
        return this.jobRepository.find({
            where: { status: entities_1.JobStatus.FAILED, completedAt: (0, typeorm_2.LessThan)(threshold) },
            order: { createdAt: 'DESC' },
        });
    }
};
exports.JobMonitorService = JobMonitorService;
exports.JobMonitorService = JobMonitorService = JobMonitorService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.Job)),
    __param(1, (0, typeorm_1.InjectRepository)(entities_1.JobLog)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository])
], JobMonitorService);

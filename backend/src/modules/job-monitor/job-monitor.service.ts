import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan } from 'typeorm';
import { Job, JobLog, JobStatus, JobPriority, JobKind, JobLogLevel } from '@database/entities';
import { JobQueryDto, CleanJobsDto } from './dto';

// The kinds that currently correspond to a real Bull queue (see job-monitor.module.ts /
// job-monitor.controller.ts#getQueue). Anything else falls back to its own kind as a label —
// no job of that kind is created yet, so there's nothing to look up in a real queue.
const QUEUE_NAME_BY_KIND: Partial<Record<JobKind, string>> = {
  [JobKind.DOCUMENT_PROCESSING]: 'statement-processing',
  [JobKind.EMAIL_SYNC]: 'email',
  [JobKind.TRANSACTION_IMPORT]: 'transaction-jobs',
  [JobKind.REPORT_GENERATION]: 'reports',
  [JobKind.INSIGHTS_GENERATION]: 'insights',
  [JobKind.CATEGORY_RECALIBRATION]: 'category-recalibration',
};

/**
 * Shapes a raw Job entity into what the admin UI (features/admin/types Job interface) expects.
 * The frontend was built against a richer job-queue shape (bullJobId, queueName, progress,
 * duration, ...) than this entity tracks — rather than rip out working UI, fill in what we can
 * derive and default the rest, so the Jobs page renders instead of throwing on a missing field.
 */
function toApiJob(job: Job) {
  const duration =
    job.startedAt && job.completedAt ? job.completedAt.getTime() - job.startedAt.getTime() : 0;

  return {
    id: job.id,
    bullJobId: job.id, // Bull is given this same id as its jobId when the job is queued.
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
    failedAt: job.status === JobStatus.FAILED ? job.completedAt : null,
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

@Injectable()
export class JobMonitorService {
  private readonly logger = new Logger(JobMonitorService.name);

  constructor(
    @InjectRepository(Job)
    private jobRepository: Repository<Job>,
    @InjectRepository(JobLog)
    private jobLogRepository: Repository<JobLog>,
  ) {}

  async createJob(kind: JobKind, userId?: string, payload?: Record<string, unknown>): Promise<Job> {
    const job = this.jobRepository.create({
      kind,
      status: JobStatus.WAITING,
      priority: JobPriority.NORMAL,
      payload,
      userId: userId ?? null,
    });
    return this.jobRepository.save(job);
  }

  async updateJobStatus(id: string, status: JobStatus, errorMessage?: string): Promise<Job | null> {
    const job = await this.jobRepository.findOne({ where: { id } });
    if (!job) {
      this.logger.warn(`Job ${id} not found`);
      return null;
    }

    job.status = status;
    if (status === JobStatus.ACTIVE && !job.startedAt) {
      job.startedAt = new Date();
    }
    if (status === JobStatus.COMPLETED) {
      job.completedAt = new Date();
    }
    if (errorMessage) {
      job.errorMessage = errorMessage;
      job.attempts += 1;
    }

    return this.jobRepository.save(job);
  }

  async logJobMessage(
    jobId: string,
    level: JobLogLevel,
    message: string,
    data?: Record<string, unknown>,
  ): Promise<void> {
    const log = this.jobLogRepository.create({ jobId, level, message, data });
    await this.jobLogRepository.save(log);
  }

  async getJobs(query: JobQueryDto) {
    const {
      status,
      userId,
      page = 1,
      limit = 20,
      sortBy = 'createdAt',
      sortOrder = 'DESC',
    } = query as any;

    const qb = this.jobRepository.createQueryBuilder('job');

    if (status) qb.andWhere('job.status = :status', { status });
    if (userId) qb.andWhere('job.userId = :userId', { userId });

    qb.orderBy(`job.${sortBy}`, sortOrder)
      .skip((page - 1) * limit)
      .take(limit);

    const [jobs, total] = await qb.getManyAndCount();
    return { jobs: jobs.map(toApiJob), total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async getJobById(id: string): Promise<Job> {
    const job = await this.jobRepository.findOne({ where: { id } });
    if (!job) throw new NotFoundException(`Job ${id} not found`);
    return job;
  }

  /** API-facing single-job fetch (see toApiJob) — use getJobById for internal callers that need the raw entity. */
  async getJobByIdForApi(id: string) {
    return toApiJob(await this.getJobById(id));
  }

  async getJobLogs(jobId: string, limit = 100): Promise<JobLog[]> {
    return this.jobLogRepository.find({
      where: { jobId },
      order: { createdAt: 'DESC' },
      take: limit,
    });
  }

  async getJobStatistics(userId?: string) {
    const qb = this.jobRepository.createQueryBuilder('job');
    if (userId) qb.where('job.userId = :userId', { userId });

    const [total, waiting, active, completed, failed, delayed, paused, byKindRows, completedJobs] =
      await Promise.all([
        qb.getCount(),
        qb.clone().andWhere('job.status = :s', { s: JobStatus.WAITING }).getCount(),
        qb.clone().andWhere('job.status = :s', { s: JobStatus.ACTIVE }).getCount(),
        qb.clone().andWhere('job.status = :s', { s: JobStatus.COMPLETED }).getCount(),
        qb.clone().andWhere('job.status = :s', { s: JobStatus.FAILED }).getCount(),
        qb.clone().andWhere('job.status = :s', { s: JobStatus.DELAYED }).getCount(),
        qb.clone().andWhere('job.status = :s', { s: JobStatus.PAUSED }).getCount(),
        qb
          .clone()
          .select('job.kind', 'kind')
          .addSelect('COUNT(*)', 'count')
          .groupBy('job.kind')
          .getRawMany(),
        qb
          .clone()
          .andWhere('job.status = :s', { s: JobStatus.COMPLETED })
          .andWhere('job.started_at IS NOT NULL')
          .andWhere('job.completed_at IS NOT NULL')
          .getMany(),
      ]);

    const totalProcessed = completed + failed;
    const byType = Object.fromEntries(byKindRows.map((row) => [row.kind, Number(row.count)]));
    const avgDuration = completedJobs.length
      ? Math.round(
          completedJobs.reduce(
            (sum, job) => sum + (job.completedAt!.getTime() - job.startedAt!.getTime()),
            0,
          ) / completedJobs.length,
        )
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

  async cleanOldJobs(dto: CleanJobsDto): Promise<number> {
    const { status, olderThanDays = 30 } = dto as any;
    const date = new Date();
    date.setDate(date.getDate() - olderThanDays);

    const qb = this.jobRepository
      .createQueryBuilder()
      .delete()
      .where('created_at < :date', { date });
    if (status) qb.andWhere('status = :status', { status });

    const result = await qb.execute();
    this.logger.log(`Cleaned ${result.affected} old jobs`);
    return result.affected || 0;
  }

  async deleteJob(id: string): Promise<void> {
    const job = await this.getJobById(id);
    await this.jobRepository.remove(job);
  }

  async checkStuckJobs(): Promise<number> {
    const threshold = new Date();
    threshold.setMinutes(threshold.getMinutes() - 30);

    const stuckJobs = await this.jobRepository
      .createQueryBuilder('job')
      .where('job.status = :status', { status: JobStatus.ACTIVE })
      .andWhere('job.started_at < :threshold', { threshold })
      .getMany();

    for (const job of stuckJobs) {
      job.status = JobStatus.STUCK;
      await this.jobRepository.save(job);
    }
    return stuckJobs.length;
  }

  async getRecentFailedJobs(minutes = 60): Promise<Job[]> {
    const threshold = new Date();
    threshold.setMinutes(threshold.getMinutes() - minutes);
    return this.jobRepository.find({
      where: { status: JobStatus.FAILED, completedAt: LessThan(threshold) },
      order: { createdAt: 'DESC' },
    });
  }
}

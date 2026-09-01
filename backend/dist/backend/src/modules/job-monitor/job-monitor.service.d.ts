import { Repository } from 'typeorm';
import { Job, JobLog, JobStatus, JobKind, JobLogLevel } from '@database/entities';
import { JobQueryDto, CleanJobsDto } from './dto';
export declare class JobMonitorService {
    private jobRepository;
    private jobLogRepository;
    private readonly logger;
    constructor(jobRepository: Repository<Job>, jobLogRepository: Repository<JobLog>);
    createJob(kind: JobKind, userId?: string, payload?: Record<string, unknown>): Promise<Job>;
    updateJobStatus(id: string, status: JobStatus, errorMessage?: string): Promise<Job | null>;
    logJobMessage(jobId: string, level: JobLogLevel, message: string, data?: Record<string, unknown>): Promise<void>;
    getJobs(query: JobQueryDto): Promise<{
        jobs: Job[];
        total: number;
        page: any;
        limit: any;
        totalPages: number;
    }>;
    getJobById(id: string): Promise<Job>;
    getJobLogs(jobId: string, limit?: number): Promise<JobLog[]>;
    getJobStatistics(userId?: string): Promise<{
        total: number;
        byStatus: {
            waiting: number;
            active: number;
            completed: number;
            failed: number;
        };
        successRate: number;
    }>;
    cleanOldJobs(dto: CleanJobsDto): Promise<number>;
    deleteJob(id: string): Promise<void>;
    checkStuckJobs(): Promise<number>;
    getRecentFailedJobs(minutes?: number): Promise<Job[]>;
}

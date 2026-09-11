import { Queue } from 'bull';
import { JobMonitorService } from './job-monitor.service';
import { JobKind } from '@database/entities';
import { JobQueryDto, RetryJobDto, QueueControlDto, CleanJobsDto } from './dto';
export declare class JobMonitorController {
    private readonly jobMonitorService;
    private reportsQueue;
    private insightsQueue;
    private emailQueue;
    private transactionJobsQueue;
    private statementProcessingQueue;
    constructor(jobMonitorService: JobMonitorService, reportsQueue: Queue, insightsQueue: Queue, emailQueue: Queue, transactionJobsQueue: Queue, statementProcessingQueue: Queue);
    getJobs(query: JobQueryDto): Promise<{
        jobs: {
            id: string;
            bullJobId: string;
            queueName: string;
            type: JobKind;
            status: import("@database/entities").JobStatus;
            priority: import("@database/entities").JobPriority;
            data: Record<string, unknown>;
            progress: any;
            result: Record<string, unknown>;
            error: string;
            stackTrace: any;
            attempts: number;
            maxAttempts: number;
            userId: string;
            startedAt: Date;
            completedAt: Date;
            failedAt: Date;
            processedBy: any;
            duration: number;
            timeout: any;
            isDuplicate: boolean;
            deduplicationKey: any;
            rateLimitKey: any;
            metadata: Record<string, unknown>;
            createdAt: Date;
            updatedAt: Date;
        }[];
        total: number;
        page: any;
        limit: any;
        totalPages: number;
    }>;
    getJobById(id: string): Promise<{
        id: string;
        bullJobId: string;
        queueName: string;
        type: JobKind;
        status: import("@database/entities").JobStatus;
        priority: import("@database/entities").JobPriority;
        data: Record<string, unknown>;
        progress: any;
        result: Record<string, unknown>;
        error: string;
        stackTrace: any;
        attempts: number;
        maxAttempts: number;
        userId: string;
        startedAt: Date;
        completedAt: Date;
        failedAt: Date;
        processedBy: any;
        duration: number;
        timeout: any;
        isDuplicate: boolean;
        deduplicationKey: any;
        rateLimitKey: any;
        metadata: Record<string, unknown>;
        createdAt: Date;
        updatedAt: Date;
    }>;
    getJobLogs(id: string): Promise<import("@database/entities").JobLog[]>;
    getStatistics(): Promise<{
        total: number;
        byStatus: {
            waiting: number;
            active: number;
            completed: number;
            failed: number;
            delayed: number;
            paused: number;
        };
        byType: any;
        successRate: number;
        avgDuration: number;
        activeJobs: number;
    }>;
    retryJob(id: string, dto: RetryJobDto): Promise<{
        success: boolean;
        message: string;
    }>;
    cancelJob(id: string): Promise<{
        success: boolean;
        message: string;
    }>;
    getQueueStatus(queueName: string): Promise<{
        queueName: string;
        isPaused: boolean;
        counts: {
            waiting: number;
            active: number;
            completed: number;
            failed: number;
            delayed: number;
            paused: number;
        };
    }>;
    controlQueue(queueName: string, dto: QueueControlDto): Promise<{
        success: boolean;
        message: string;
    }>;
    cleanJobs(dto: CleanJobsDto): Promise<{
        success: boolean;
        message: string;
    }>;
    checkStuckJobs(): Promise<{
        success: boolean;
        message: string;
    }>;
    getQueues(): Promise<{
        queues: {
            name: string;
            description: string;
        }[];
    }>;
    private getQueue;
}

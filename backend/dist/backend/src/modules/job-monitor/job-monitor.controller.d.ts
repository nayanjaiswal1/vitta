import { Queue } from 'bull';
import { JobMonitorService } from './job-monitor.service';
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
        jobs: import("@database/entities").Job[];
        total: number;
        page: any;
        limit: any;
        totalPages: number;
    }>;
    getJobById(id: string): Promise<import("@database/entities").Job>;
    getJobLogs(id: string): Promise<import("@database/entities").JobLog[]>;
    getStatistics(): Promise<{
        total: number;
        byStatus: {
            waiting: number;
            active: number;
            completed: number;
            failed: number;
        };
        successRate: number;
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

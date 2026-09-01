import { Queue } from 'bull';
import { Repository } from 'typeorm';
import { User, EmailConnection } from '@database/entities';
import { JobMonitorService } from '../job-monitor.service';
export declare class JobSchedulerService {
    private userRepository;
    private emailConnectionRepository;
    private reportsQueue;
    private insightsQueue;
    private emailQueue;
    private readonly jobMonitorService;
    private readonly logger;
    constructor(userRepository: Repository<User>, emailConnectionRepository: Repository<EmailConnection>, reportsQueue: Queue, insightsQueue: Queue, emailQueue: Queue, jobMonitorService: JobMonitorService);
    handleDailyBudgetRefresh(): Promise<void>;
    handleHourlyEmailSync(): Promise<void>;
    handleDailyEmailSync(): Promise<void>;
    handleWeeklyInsights(): Promise<void>;
    handleMonthlyReports(): Promise<void>;
    handleDailyBackupVerification(): Promise<void>;
    handleHourlyCacheCleanup(): Promise<void>;
    handleDailyNotificationDigest(): Promise<void>;
    handleStuckJobsCheck(): Promise<void>;
    handleCleanOldJobs(): Promise<void>;
}

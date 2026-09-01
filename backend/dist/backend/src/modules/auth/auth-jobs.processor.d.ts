import { Job } from 'bull';
import { AuthService } from './auth.service';
export declare const AUTH_JOBS_QUEUE = "auth-jobs";
export interface DemoUserCleanupJob {
    userId: string;
}
export declare class AuthJobsProcessor {
    private authService;
    private readonly logger;
    constructor(authService: AuthService);
    handleDemoUserCleanup(job: Job<DemoUserCleanupJob>): Promise<{
        success: boolean;
    }>;
}

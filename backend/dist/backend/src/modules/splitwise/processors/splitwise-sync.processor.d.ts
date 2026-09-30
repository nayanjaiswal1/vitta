import { Job } from 'bull';
import { SplitwiseSyncService } from '../splitwise-sync.service';
export interface SplitwiseSyncJobData {
    userId: string;
}
export declare class SplitwiseSyncProcessor {
    private readonly syncService;
    private readonly logger;
    constructor(syncService: SplitwiseSyncService);
    handleSync(job: Job<SplitwiseSyncJobData>): Promise<{
        groupsSynced: number;
        expensesSynced: number;
    }>;
}

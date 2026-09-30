import { Queue } from 'bull';
import { SplitwiseService } from './splitwise.service';
import { SplitwiseCallbackDto } from './dto/splitwise-callback.dto';
import { SplitwiseConnectKeyDto } from './dto/splitwise-connect-key.dto';
import { SplitwiseSyncJobData } from './processors/splitwise-sync.processor';
export declare class SplitwiseController {
    private readonly splitwiseService;
    private readonly queue;
    constructor(splitwiseService: SplitwiseService, queue: Queue<SplitwiseSyncJobData>);
    connect(userId: string): {
        url: string;
    };
    callbackGet(code?: string, state?: string, error?: string): Promise<{
        url: string;
    }>;
    callbackPost(userId: string, dto: SplitwiseCallbackDto): Promise<import("../../database/entities").OAuthConnection>;
    connectWithApiKey(userId: string, dto: SplitwiseConnectKeyDto): Promise<import("../../database/entities").OAuthConnection>;
    status(userId: string): Promise<{
        connected: false;
        isActive?: undefined;
        email?: undefined;
        lastSyncedAt?: undefined;
        connectedAt?: undefined;
    } | {
        connected: true;
        isActive: boolean;
        email: string;
        lastSyncedAt: Date;
        connectedAt: Date;
    }>;
    disconnect(userId: string): Promise<{
        message: string;
    }>;
    sync(userId: string): Promise<{
        queued: boolean;
        jobId: import("bull").JobId;
    }>;
}

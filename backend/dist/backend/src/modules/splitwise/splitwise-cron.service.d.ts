import { Repository } from 'typeorm';
import { Queue } from 'bull';
import { OAuthConnection } from '@database/entities';
import { SplitwiseSyncJobData } from './processors/splitwise-sync.processor';
export declare class SplitwiseCronService {
    private readonly connectionRepository;
    private readonly queue;
    private readonly logger;
    constructor(connectionRepository: Repository<OAuthConnection>, queue: Queue<SplitwiseSyncJobData>);
    enqueueAllActiveSyncs(): Promise<void>;
}

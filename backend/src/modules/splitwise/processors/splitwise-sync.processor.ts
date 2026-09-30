import { Process, Processor } from '@nestjs/bull';
import { Logger } from '@nestjs/common';
import { Job } from 'bull';
import { SplitwiseSyncService } from '../splitwise-sync.service';

export interface SplitwiseSyncJobData {
  userId: string;
}

@Processor('splitwise')
export class SplitwiseSyncProcessor {
  private readonly logger = new Logger(SplitwiseSyncProcessor.name);

  constructor(private readonly syncService: SplitwiseSyncService) {}

  @Process('sync-user')
  async handleSync(job: Job<SplitwiseSyncJobData>) {
    const { userId } = job.data;
    try {
      const result = await this.syncService.syncUser(userId);
      this.logger.log(`Splitwise sync complete for user ${userId}: ${JSON.stringify(result)}`);
      return result;
    } catch (error) {
      this.logger.error(`Splitwise sync failed for user ${userId}: ${(error as Error).message}`);
      throw error;
    }
  }
}

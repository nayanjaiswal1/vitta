import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bull';
import { OAuthConnection, OAuthProvider } from '@database/entities';
import { SplitwiseSyncJobData } from './processors/splitwise-sync.processor';

@Injectable()
export class SplitwiseCronService {
  private readonly logger = new Logger(SplitwiseCronService.name);

  constructor(
    @InjectRepository(OAuthConnection)
    private readonly connectionRepository: Repository<OAuthConnection>,
    @InjectQueue('splitwise') private readonly queue: Queue<SplitwiseSyncJobData>,
  ) {}

  @Cron(CronExpression.EVERY_30_MINUTES)
  async enqueueAllActiveSyncs(): Promise<void> {
    const connections = await this.connectionRepository.find({
      where: { provider: OAuthProvider.SPLITWISE, isActive: true },
    });

    for (const connection of connections) {
      await this.queue.add('sync-user', { userId: connection.userId });
    }

    if (connections.length > 0) {
      this.logger.log(`Enqueued Splitwise sync for ${connections.length} connection(s)`);
    }
  }
}

import { OnQueueActive, OnQueueCompleted, OnQueueFailed, Process, Processor } from '@nestjs/bull';
import { Job } from 'bull';
import { JobStatus } from '@database/entities';
import { JobMonitorService } from '../job-monitor/job-monitor.service';
import { StatementSyncService } from './statement-sync.service';
import { ApplyStatementSyncDto } from './dto/apply-statement-sync.dto';

export const STATEMENT_SYNC_QUEUE = 'statement-sync';

export interface StatementSyncApplyJobData {
  userId: string;
  dto: ApplyStatementSyncDto;
}

/** Runs a reviewed statement sync in the background, so a large file doesn't hold a request. */
@Processor(STATEMENT_SYNC_QUEUE)
export class StatementSyncProcessor {
  constructor(
    private readonly statementSyncService: StatementSyncService,
    private readonly jobMonitorService: JobMonitorService,
  ) {}

  @Process('apply')
  apply(job: Job<StatementSyncApplyJobData>) {
    return this.statementSyncService.apply(job.data.userId, job.data.dto, (percent) =>
      job.progress(percent),
    );
  }

  @OnQueueActive()
  onActive(job: Job) {
    void this.jobMonitorService.updateJobStatus(String(job.id), JobStatus.ACTIVE);
  }

  @OnQueueCompleted()
  onCompleted(job: Job) {
    void this.jobMonitorService.updateJobStatus(String(job.id), JobStatus.COMPLETED);
  }

  @OnQueueFailed()
  onFailed(job: Job, error: Error) {
    void this.jobMonitorService.updateJobStatus(String(job.id), JobStatus.FAILED, error.message);
  }
}

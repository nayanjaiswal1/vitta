import { Processor, Process, OnQueueActive, OnQueueCompleted, OnQueueFailed } from '@nestjs/bull';
import { Job } from 'bull';
import { Logger } from '@nestjs/common';
import { CategoriesService } from './categories.service';
import { JobMonitorService } from '../job-monitor/job-monitor.service';
import { JobStatus } from '@database/entities';
import { RecalibrationAction } from './dto/recalibration.dto';

export interface CategoryRecalibrationJobData {
  userId: string;
  actions: RecalibrationAction[];
}

@Processor('category-recalibration')
export class CategoryRecalibrationProcessor {
  private readonly logger = new Logger(CategoryRecalibrationProcessor.name);

  constructor(
    private readonly categoriesService: CategoriesService,
    private readonly jobMonitorService: JobMonitorService,
  ) {}

  @Process('apply-recalibration')
  async handleApplyRecalibration(job: Job<CategoryRecalibrationJobData>) {
    this.logger.log(
      `[Job ${job.id}] Applying ${job.data.actions.length} category recalibration action(s) for user ${job.data.userId}`,
    );

    try {
      const result = await this.categoriesService.applyRecalibration(
        job.data.userId,
        job.data.actions,
      );

      this.logger.log(
        `[Job ${job.id}] ✅ Recalibration applied: ${result.applied.length} applied, ${result.skipped.length} skipped`,
      );

      await job.progress(100);
      return result;
    } catch (error) {
      this.logger.error(`[Job ${job.id}] ❌ Recalibration failed: ${error.message}`, error.stack);
      throw error;
    }
  }

  @OnQueueActive()
  onActive(job: Job<CategoryRecalibrationJobData>) {
    this.logger.log(`[Job ${job.id}] Started recalibration for user ${job.data.userId}`);
    if (job.name === 'apply-recalibration') {
      void this.jobMonitorService.updateJobStatus(String(job.id), JobStatus.ACTIVE);
    }
  }

  @OnQueueCompleted()
  onCompleted(job: Job<CategoryRecalibrationJobData>) {
    this.logger.log(`[Job ${job.id}] Completed recalibration for user ${job.data.userId}`);
    if (job.name === 'apply-recalibration') {
      void this.jobMonitorService.updateJobStatus(String(job.id), JobStatus.COMPLETED);
    }
  }

  @OnQueueFailed()
  onFailed(job: Job<CategoryRecalibrationJobData>, error: Error) {
    this.logger.error(
      `[Job ${job.id}] ❌ Failed recalibration for user ${job.data.userId}. Error: ${error.message}`,
    );
    if (job.name === 'apply-recalibration') {
      void this.jobMonitorService.updateJobStatus(String(job.id), JobStatus.FAILED, error.message);
    }
  }
}

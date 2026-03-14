import { Process, Processor } from '@nestjs/bull';
import { Job } from 'bull';
import { Logger } from '@nestjs/common';
import { AuthService } from './auth.service';

export const AUTH_JOBS_QUEUE = 'auth-jobs';

export interface DemoUserCleanupJob {
  userId: string;
}

/**
 * Processor for auth-related background jobs
 * Handles demo user cleanup reliably using Bull queue
 */
@Processor(AUTH_JOBS_QUEUE)
export class AuthJobsProcessor {
  private readonly logger = new Logger(AuthJobsProcessor.name);

  constructor(private authService: AuthService) {}

  /**
   * Process demo user cleanup job
   * Ensures reliable cleanup of demo users after logout
   */
  @Process('demo-user-cleanup')
  async handleDemoUserCleanup(job: Job<DemoUserCleanupJob>) {
    const { userId } = job.data;

    this.logger.log(`Processing demo user cleanup for user ${userId}`);

    try {
      await this.authService.deleteDemoUser(userId);
      this.logger.log(`Successfully cleaned up demo user ${userId}`);
      return { success: true };
    } catch (error) {
      this.logger.error(
        `Failed to cleanup demo user ${userId}`,
        error instanceof Error ? error.stack : String(error),
      );
      // Throw to trigger retry - Bull will handle retries based on queue config
      throw error;
    }
  }
}

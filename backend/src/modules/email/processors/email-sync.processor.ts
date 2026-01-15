import { Process, Processor } from '@nestjs/bull';
import { Logger } from '@nestjs/common';
import { Job } from 'bull';
import { EmailService } from '../email.service';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EmailConnection, ConnectionStatus, NotificationType } from '@database/entities';
import { NotificationsService } from '@modules/notifications/notifications.service';

export interface EmailSyncJobData {
  userId: string;
  connectionId?: string;
  notifyUser?: boolean;
}

@Processor('email')
export class EmailSyncProcessor {
  private readonly logger = new Logger(EmailSyncProcessor.name);

  constructor(
    private readonly emailService: EmailService,
    @InjectRepository(EmailConnection)
    private emailConnectionRepository: Repository<EmailConnection>,
    private readonly notificationsService: NotificationsService,
  ) {}

  @Process('sync-emails')
  async handleEmailSync(job: Job<EmailSyncJobData>) {
    const { userId, connectionId, notifyUser = true } = job.data;

    this.logger.log(
      `Processing email sync for user ${userId}${connectionId ? ` connection ${connectionId}` : ' (all connections)'}`,
    );

    try {
      let connections: EmailConnection[];

      if (connectionId) {
        // Sync specific connection
        const connection = await this.emailConnectionRepository.findOne({
          where: { id: connectionId, userId },
        });

        if (!connection) {
          throw new Error(`Email connection ${connectionId} not found`);
        }

        connections = [connection];
      } else {
        // Sync all active connections for user
        connections = await this.emailConnectionRepository.find({
          where: {
            userId,
            isActive: true,
            status: ConnectionStatus.CONNECTED,
          },
        });
      }

      if (connections.length === 0) {
        this.logger.log(`No active email connections found for user ${userId}`);
        return {
          success: true,
          message: 'No active email connections to sync',
          connectionsProcessed: 0,
        };
      }

      const results = [];
      let totalTransactions = 0;
      let totalEmails = 0;

      for (const connection of connections) {
        try {
          // Check if autoSync is enabled
          if (!connection.preferences?.autoSync && !connectionId) {
            this.logger.debug(`Skipping connection ${connection.id} - autoSync disabled`);
            continue;
          }

          this.logger.log(`Syncing connection ${connection.id} (${connection.email})`);

          const result = await this.emailService.syncEmails(userId, {
            connectionId: connection.id,
          });

          results.push({
            connectionId: connection.id,
            email: connection.email,
            ...result,
          });

          totalTransactions += result.transactionsSaved || 0;
          totalEmails += result.emailsProcessed || 0;

          this.logger.log(
            `Sync completed for ${connection.email}: ${result.emailsProcessed} emails, ${result.transactionsSaved} transactions`,
          );
        } catch (error) {
          this.logger.error(`Failed to sync connection ${connection.id}`, error.stack);
          results.push({
            connectionId: connection.id,
            email: connection.email,
            success: false,
            error: error.message,
          });
        }
      }

      const summary = {
        success: true,
        connectionsProcessed: results.length,
        totalEmailsProcessed: totalEmails,
        totalTransactionsSaved: totalTransactions,
        results,
        notifyUser,
      };

      this.logger.log(
        `Email sync completed for user ${userId}: ${totalEmails} emails, ${totalTransactions} transactions`,
      );

      // Send notification if requested and transactions were found
      if (notifyUser && totalTransactions > 0) {
        this.logger.log(
          `Notification: ${totalTransactions} new transaction(s) extracted from email for user ${userId}`,
        );

        try {
          await this.notificationsService.create(userId, {
            title: 'New Transactions from Email',
            message: `${totalTransactions} new transaction(s) have been extracted from your emails`,
            type: NotificationType.EMAIL_SYNC,
            data: {
              transactionCount: totalTransactions,
              emailsProcessed: totalEmails,
              connectionsProcessed: results.length,
            },
            link: '/transactions',
          });
          this.logger.log(`Notification sent to user ${userId}`);
        } catch (error) {
          this.logger.error(`Failed to send notification to user ${userId}:`, error);
          // Don't throw - notification failure shouldn't break the sync
        }
      }

      return summary;
    } catch (error) {
      this.logger.error(`Email sync job failed for user ${userId}`, error.stack);
      throw error;
    }
  }

  @Process('sync-single-connection')
  async handleSingleConnectionSync(job: Job<EmailSyncJobData>) {
    const { userId, connectionId } = job.data;

    if (!connectionId) {
      throw new Error('Connection ID is required for single connection sync');
    }

    this.logger.log(`Processing single connection sync: ${connectionId}`);

    try {
      const result = await this.emailService.syncEmails(userId, { connectionId });

      this.logger.log(
        `Single connection sync completed: ${result.emailsProcessed} emails, ${result.transactionsSaved} transactions`,
      );

      return {
        success: true,
        ...result,
      };
    } catch (error) {
      this.logger.error(`Single connection sync failed for ${connectionId}`, error.stack);
      throw error;
    }
  }
}

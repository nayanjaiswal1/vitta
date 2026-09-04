import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { BullModule } from '@nestjs/bull';
import { EmailService } from './email.service';
import { EmailController } from './email.controller';
import { GmailOAuthService } from './gmail-oauth.service';
import { EmailParserService } from './email-parser.service';
import { EmailCategorizationService } from './email-categorization.service';
import { EmailSyncProcessor } from './processors/email-sync.processor';
import { GmailService } from './services/gmail.service';
import { EmailClassificationService } from './services/email-classification.service';
import {
  EmailConnection,
  Transaction,
  Account,
  EmailMessage,
  Category,
  User,
} from '@database/entities';
import { AiModule } from '@modules/ai/ai.module';
import { SettingsModule } from '@modules/settings/settings.module';
import { MailModule } from '@modules/mail/mail.module';
import { ImportModule } from '../import/import.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([EmailConnection, Transaction, Account, EmailMessage, Category, User]),
    BullModule.registerQueue({
      name: 'email',
      defaultJobOptions: {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 2000,
        },
        removeOnComplete: {
          age: 3600, // Keep completed jobs for 1 hour
          count: 100, // Keep last 100 completed jobs
        },
        removeOnFail: {
          age: 86400, // Keep failed jobs for 24 hours
        },
      },
      limiter: {
        max: 50, // Max 50 jobs processed per interval
        duration: 60000, // Per 1 minute (respects Gmail API limits)
      },
      settings: {
        stalledInterval: 30000, // Check for stalled jobs every 30s
        maxStalledCount: 2, // Retry stalled jobs max 2 times
        lockDuration: 300000, // Lock jobs for 5 minutes max
        lockRenewTime: 150000, // Renew lock every 2.5 minutes
      },
    }),
    ConfigModule,
    AiModule,
    SettingsModule,
    MailModule,
    ImportModule,
  ],
  controllers: [EmailController],
  providers: [
    EmailService,
    GmailOAuthService,
    EmailParserService,
    EmailCategorizationService,
    EmailSyncProcessor,
    GmailService,
    EmailClassificationService,
  ],
  exports: [EmailService],
})
export class EmailModule {}
